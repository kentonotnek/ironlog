package ironlog.shell;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.activity.result.ActivityResult;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.json.JSONArray;

/** What the page can ask Android to do. The page's side of this is mobile/shell.js. */
@CapacitorPlugin(name = "Shell")
public class ShellPlugin extends Plugin {

    @Override
    public void load() {
        FileStore store = new FileStore(new File(getContext().getFilesDir(), "ironlog"));
        getBridge().getWebView().addJavascriptInterface(new SavedFiles(store), "IronLogFiles");
    }

    /** The text waiting to be saved. On disk, as Android may close the app while its save dialog is open. */
    private File staged() {
        return new File(getContext().getCacheDir(), "save-file.tmp");
    }

    /**
     * Saved data. The page calls these directly and waits for the answer, so it knows
     * at once whether a save worked. Errors come back as text: exceptions do not cross over.
     */
    private class SavedFiles {

        private final FileStore store;

        SavedFiles(FileStore store) {
            this.store = store;
        }

        @JavascriptInterface
        public String read(String key) {
            JSObject res = new JSObject();
            try {
                String value = store.read(key);
                if (value != null) res.put("value", value);
            } catch (Exception e) {
                res.put("error", message(e));
            }
            return res.toString();
        }

        @JavascriptInterface
        public String write(String key, String value) {
            try {
                store.write(key, value);
                return "";
            } catch (Exception e) {
                return message(e);
            }
        }

        @JavascriptInterface
        public String remove(String key) {
            try {
                store.remove(key);
                return "";
            } catch (Exception e) {
                return message(e);
            }
        }

        @JavascriptInterface
        public String keys() {
            return new JSONArray(store.keys()).toString();
        }

        @JavascriptInterface
        public String stage(String text) {
            try {
                Files.write(staged().toPath(), text.getBytes(StandardCharsets.UTF_8));
                return "";
            } catch (Exception e) {
                return message(e);
            }
        }
    }

    private static String message(Exception e) {
        return e.getClass().getSimpleName() + ": " + e.getMessage();
    }

    /** Lets the user pick where to save the staged text: the phone, Google Drive, and so on. */
    @PluginMethod
    public void saveFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "iron-log.txt"));
        startActivityForResult(call, intent, "onSavePicked");
    }

    @ActivityCallback
    private void onSavePicked(PluginCall call, ActivityResult result) {
        Uri uri = result.getData() == null ? null : result.getData().getData();
        boolean picked = result.getResultCode() == Activity.RESULT_OK && uri != null;
        // Off the main thread: the place picked may be a slow one, such as Drive
        getBridge().execute(() -> {
            String error = null;
            if (picked) {
                try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException("Could not open the file");
                    Files.copy(staged().toPath(), out);
                } catch (Exception e) {
                    error = message(e);
                }
            }
            staged().delete();
            if (call == null) return; // the app was restarted meanwhile; the page is not waiting any more
            if (error != null) call.reject(error);
            else call.resolve(new JSObject().put("saved", picked));
        });
    }

    /** Matches the system bars to the app's own light or dark setting. */
    @PluginMethod
    public void theme(PluginCall call) {
        boolean light = call.getBoolean("light", false);
        int background = android.graphics.Color.parseColor(call.getString("background", light ? "#f4f4f4" : "#0f0f0f"));
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            w.getDecorView().setBackgroundColor(background);
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(w, w.getDecorView());
            bars.setAppearanceLightStatusBars(light);
            bars.setAppearanceLightNavigationBars(light);
            call.resolve();
        });
    }

    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = call.getBoolean("on", false);
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            if (on) w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else w.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }
}
