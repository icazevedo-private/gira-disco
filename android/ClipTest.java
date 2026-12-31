package net.giradisco.dj;
import java.io.*;
public class ClipTest {
    public static void main(String[] args) throws Exception {
        Clip c = new Clip(100);
        assert c.tick(110,false)==Clip.Step.WAIT;
        assert c.tick(4000,true)==Clip.Step.WAIT;
        assert c.tick(33999,true)==Clip.Step.WAIT;
        assert c.tick(34000,true)==Clip.Step.PAUSE;
        assert c.tick(35000,true)==Clip.Step.STOP;
        Clip manual = new Clip(0);
        assert manual.tick(50,true)==Clip.Step.WAIT;
        assert manual.tick(2500,false)==Clip.Step.STOP;
        assert manual.tick(30100,true)==Clip.Step.STOP;
        Clip timeout = new Clip(0);
        assert timeout.tick(15000,false)==Clip.Step.STOP;
        assert timeout.tick(20000,true)==Clip.Step.STOP;
        assert Clip.player("https://music.youtube.com.bad.example/watch?v=12345678901")==null;
        assert Clip.player("intent://evil.example")==null;
        assert Clip.player("https://music.youtube.com/watch?v=12345678901&t=73").equals("com.google.android.apps.youtube.music");
        assert Clip.player("https://www.youtube.com/watch?v=12345678901&t=73s").equals("com.google.android.youtube");
        int count = 0;
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(System.in))) {
            String url;
            while ((url=reader.readLine())!=null) {
                assert Clip.player(url)!=null : url;
                count++;
            }
        }
        assert count>1000;
        System.out.println("Android: 30 s after detection, manual stop, single pause, timeout and "+count+" links OK");
    }
}
