package ironlog.shell;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.List;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class FileStoreTest {

    @Rule
    public TemporaryFolder tmp = new TemporaryFolder();

    private File dir;
    private FileStore store;

    @Before
    public void setUp() {
        dir = new File(tmp.getRoot(), "ironlog");
        store = new FileStore(dir);
    }

    @Test
    public void nothingSavedYet() throws IOException {
        assertNull(store.read("ironlog_v1"));
        assertEquals(List.of(), store.keys());
        store.remove("ironlog_v1");
    }

    @Test
    public void roundTripSurvivesAReopen() throws IOException {
        String text = "## 2026-12-28\nPullup\n- 45# 10 💪 ×3";
        store.write("ironlog_v1", "old and longer than the new text, to catch leftovers at the end of the file");
        store.write("ironlog_v1", text);
        assertEquals(text, new FileStore(dir).read("ironlog_v1"));
        assertFalse(new File(dir, "ironlog_v1.tmp").exists());
    }

    @Test
    public void emptyTextIsNotTheSameAsNothing() throws IOException {
        store.write("ironlog_v1", "");
        assertEquals("", store.read("ironlog_v1"));
    }

    @Test
    public void removeAndKeys() throws IOException {
        store.write("ironlog_v1", "a");
        store.write("ironlog_plan", "b");
        store.remove("ironlog_v1");
        Files.write(new File(dir, "ironlog_plan.tmp").toPath(), new byte[] { 1 }); // left by a crash
        assertEquals(List.of("ironlog_plan"), store.keys());
    }

    @Test
    public void failedWriteKeepsTheOldVersion() throws IOException {
        store.write("ironlog_v1", "good");
        assertTrue(new File(dir, "ironlog_v1.tmp").mkdir()); // the temporary file cannot be written
        assertThrows(IOException.class, () -> store.write("ironlog_v1", "new"));
        assertEquals("good", store.read("ironlog_v1"));
    }

    @Test
    public void neverOverwritesDataItCouldNotRead() throws IOException {
        File f = new File(dir, "ironlog_v1");
        assertTrue(f.mkdirs()); // exists but reading it fails
        assertThrows(IOException.class, () -> store.read("ironlog_v1"));
        assertThrows(IOException.class, () -> store.write("ironlog_v1", "sample log"));
        assertTrue(f.delete());
        assertNull(store.read("ironlog_v1"));
    }

    @Test
    public void refusesOtherPaths() {
        for (String key : new String[] { "../x", "ironlog_../x", "ironlog_a/b", "other", "", null }) {
            assertThrows(IOException.class, () -> store.write(key, "x"));
        }
    }
}
