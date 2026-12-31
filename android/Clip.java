package net.giradisco.dj;

import java.net.URI;
import java.util.Locale;

// Pure Java so the timing and URL policy are testable without a device.
final class Clip {
    enum Step { WAIT, PAUSE, STOP }
    static final long DURATION = 30_000;
    private final long opened;
    private long started = -1;
    private boolean finished;

    Clip(long now) { opened = now; }

    Step tick(long now, boolean playing) {
        if (finished) return Step.STOP;
        if (started < 0) {
            if (now - opened >= 15_000) {
                finished = true;
                return Step.STOP;
            }
            if (!playing) return Step.WAIT;
            started = now;
        }
        if (!playing || now - started >= DURATION) {
            finished = true;
            return playing ? Step.PAUSE : Step.STOP;
        }
        return Step.WAIT;
    }

    static String player(String link) {
        if (link == null || link.length() > 400) return null;
        try {
            URI url = URI.create(link);
            if (!"https".equals(url.getScheme()) || url.getUserInfo() != null ||
                    url.getPort() != -1 || url.getHost() == null || url.getFragment() != null) return null;
            String host = url.getHost().toLowerCase(Locale.ROOT);
            String path = url.getRawPath();
            switch (host) {
                case "music.youtube.com":
                case "www.youtube.com":
                    if (!"/watch".equals(path) || url.getRawQuery() == null ||
                            !url.getRawQuery().matches("v=[A-Za-z0-9_-]{11}(&t=[0-9]{1,4}s?)?")) return null;
                    return host.startsWith("music.") ? "com.google.android.apps.youtube.music" : "com.google.android.youtube";
                case "deezer.com":
                case "www.deezer.com":
                    return path.matches("/([a-z]+/)?track/[0-9]+/?") ? "deezer.android.app" : null;
                case "open.spotify.com":
                    return path.matches("/(intl-[a-z]+/)?track/[A-Za-z0-9]{22}/?") ? "com.spotify.music" : null;
                case "music.apple.com":
                    return path.matches("/[a-z]{2}/(song|album)/(.+/)?[0-9]+/?") ? "com.apple.android.music" : null;
                default: return null;
            }
        } catch (IllegalArgumentException ex) { return null; }
    }
}
