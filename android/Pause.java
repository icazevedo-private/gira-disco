package net.giradisco.dj;

import android.app.*;
import android.content.Intent;
import android.media.AudioManager;
import android.os.*;
import android.view.KeyEvent;

public final class Pause extends Service {
    private static final String CHANNEL = "dj";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock wake;
    private Clip clip;
    private AudioManager audio;
    private int current;

    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent intent, int flags, int id) {
        handler.removeCallbacksAndMessages(null);
        current = id;
        if (intent == null || "cancel".equals(intent.getAction())) {
            end();
            return START_NOT_STICKY;
        }
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Trecho do DJ",NotificationManager.IMPORTANCE_LOW));
        int immutable = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent cancel = PendingIntent.getService(this, 1,
                new Intent(this,Pause.class).setAction("cancel"), immutable);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this,DJ.class), immutable);
        Notification notification = new Notification.Builder(this,CHANNEL)
                .setSmallIcon(android.R.drawable.ic_media_pause)
                .setContentTitle("Gira Disco DJ")
                .setContentText("Pausar a mídia ativa após 30 s de áudio")
                .setContentIntent(open).setOngoing(true)
                .addAction(new Notification.Action.Builder(null,"Cancelar pausa",cancel).build()).build();
        startForeground(1,notification);
        if (wake == null) {
            wake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"GiraDisco:Trecho");
            wake.setReferenceCounted(false);
        }
        wake.acquire(48000);
        audio = getSystemService(AudioManager.class);
        clip = new Clip(SystemClock.elapsedRealtime());
        handler.postDelayed(this::tick, 250);
        return START_NOT_STICKY;
    }
    private void tick() {
        Clip.Step next = clip.tick(SystemClock.elapsedRealtime(), audio.isMusicActive());
        if (next == Clip.Step.WAIT) {
            handler.postDelayed(this::tick, 250);
            return;
        }
        try {
            if (next == Clip.Step.PAUSE) {
                audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_MEDIA_PAUSE));
                audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_MEDIA_PAUSE));
            }
        } finally { end(); }
    }
    private void end() {
        handler.removeCallbacksAndMessages(null);
        if (wake != null && wake.isHeld()) wake.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf(current);
    }
    @Override public void onTimeout(int startId) { end(); }
    @Override public void onTimeout(int startId,int type) { end(); }
    @Override public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (wake != null && wake.isHeld()) wake.release();
        super.onDestroy();
    }
}
