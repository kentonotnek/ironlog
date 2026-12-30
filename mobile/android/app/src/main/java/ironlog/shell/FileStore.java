package ironlog.shell;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Saved data as one file per key. A write goes to a temporary file, is flushed to
 * the disk, and then replaces the old file in one step, so a crash or a flat
 * battery leaves either the old version or the new one, never half a file.
 */
class FileStore {

    private static final Pattern KEY = Pattern.compile("ironlog_[a-z0-9_]+");
    private final File dir;
    // Keys whose file exists but could not be read. The page treats unreadable as
    // empty, so writing to them is refused rather than replacing a real log.
    private final Set<String> unreadable = new HashSet<>();

    FileStore(File dir) {
        this.dir = dir;
    }

    /** The saved text, or null if nothing is saved under this key. */
    synchronized String read(String key) throws IOException {
        File f = file(key);
        if (!f.exists()) return null;
        try {
            String text = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
            unreadable.remove(key);
            return text;
        } catch (IOException e) {
            unreadable.add(key);
            throw e;
        }
    }

    synchronized void write(String key, String value) throws IOException {
        File f = file(key);
        if (unreadable.contains(key)) throw new IOException("Existing data for " + key + " could not be read");
        Files.createDirectories(dir.toPath());
        File tmp = new File(dir, key + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(value.getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
        }
        Files.move(tmp.toPath(), f.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
    }

    synchronized void remove(String key) throws IOException {
        Files.deleteIfExists(file(key).toPath());
    }

    synchronized List<String> keys() {
        List<String> out = new ArrayList<>();
        String[] names = dir.list();
        if (names != null) for (String n : names) if (KEY.matcher(n).matches()) out.add(n);
        return out;
    }

    private File file(String key) throws IOException {
        if (key == null || !KEY.matcher(key).matches()) throw new IOException("Bad key: " + key);
        return new File(dir, key);
    }
}
