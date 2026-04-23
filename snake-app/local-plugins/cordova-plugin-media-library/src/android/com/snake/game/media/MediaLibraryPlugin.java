package com.snake.game.media;

import android.Manifest;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.apache.cordova.PermissionHelper;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MediaLibraryPlugin extends CordovaPlugin {
    private static final String ACTION_PREPARE_LIBRARY = "prepareLibrary";
    private static final String ACTION_PLAY = "play";
    private static final String ACTION_PAUSE = "pause";
    private static final String ACTION_RESUME = "resume";
    private static final String ACTION_STOP = "stop";
    private static final String ACTION_SET_VOLUME = "setVolume";
    private static final String ACTION_GET_STATUS = "getStatus";
    private static final int REQUEST_CODE_READ_AUDIO = 5101;

    private CallbackContext pendingPermissionCallback;
    private MediaPlayer mediaPlayer;
    private String currentTrackUri;
    private float volume = 0.15f;
    private boolean shouldResumeAfterPause;

    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callbackContext) throws JSONException {
        switch (action) {
            case ACTION_PREPARE_LIBRARY:
                prepareLibrary(callbackContext);
                return true;
            case ACTION_PLAY:
                play(args.optJSONObject(0), callbackContext);
                return true;
            case ACTION_PAUSE:
                pause(callbackContext);
                return true;
            case ACTION_RESUME:
                resume(callbackContext);
                return true;
            case ACTION_STOP:
                stop(callbackContext);
                return true;
            case ACTION_SET_VOLUME:
                setVolume((float) args.optDouble(0, volume), callbackContext);
                return true;
            case ACTION_GET_STATUS:
                callbackContext.success(buildStatus());
                return true;
            default:
                return false;
        }
    }

    private void prepareLibrary(CallbackContext callbackContext) {
        if (hasReadPermission()) {
            cordova.getThreadPool().execute(() -> sendLibrary(callbackContext, true));
            return;
        }

        pendingPermissionCallback = callbackContext;
        PermissionHelper.requestPermission(this, REQUEST_CODE_READ_AUDIO, getReadPermission());
    }

    @Override
    public void onRequestPermissionResult(int requestCode, String[] permissions, int[] grantResults) throws JSONException {
        if (requestCode != REQUEST_CODE_READ_AUDIO || pendingPermissionCallback == null) {
            return;
        }

        CallbackContext callbackContext = pendingPermissionCallback;
        pendingPermissionCallback = null;

        boolean granted = grantResults.length > 0;
        for (int result : grantResults) {
            if (result != PackageManager.PERMISSION_GRANTED) {
                granted = false;
                break;
            }
        }

        if (granted) {
            cordova.getThreadPool().execute(() -> sendLibrary(callbackContext, true));
            return;
        }

        callbackContext.success(buildLibraryPayload(false, new JSONArray()));
    }

    private void sendLibrary(CallbackContext callbackContext, boolean granted) {
        try {
            JSONArray tracks = granted ? queryTracks() : new JSONArray();
            callbackContext.success(buildLibraryPayload(granted, tracks));
        } catch (Exception e) {
            callbackContext.error("Failed to read media library: " + e.getMessage());
        }
    }

    private JSONArray queryTracks() throws JSONException {
        JSONArray tracks = new JSONArray();
        Uri collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
        String[] projection = new String[] {
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.TITLE,
            MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.DISPLAY_NAME,
            MediaStore.Audio.Media.DURATION,
            MediaStore.Audio.Media.MIME_TYPE,
            MediaStore.Audio.Media.SIZE
        };

        try (Cursor cursor = cordova.getContext().getContentResolver().query(
            collection,
            projection,
            MediaStore.Audio.Media.IS_MUSIC + " != 0",
            null,
            MediaStore.Audio.Media._ID + " ASC"
        )) {
            if (cursor == null) {
                return tracks;
            }

            int idIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
            int titleIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
            int artistIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
            int displayNameIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME);
            int durationIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
            int mimeTypeIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE);
            int sizeIndex = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE);

            while (cursor.moveToNext()) {
                long id = cursor.getLong(idIndex);
                Uri contentUri = ContentUris.withAppendedId(collection, id);

                JSONObject track = new JSONObject();
                track.put("id", id);
                track.put("title", cursor.getString(titleIndex));
                track.put("artist", cursor.getString(artistIndex));
                track.put("displayName", cursor.getString(displayNameIndex));
                track.put("duration", cursor.getLong(durationIndex));
                track.put("mimeType", cursor.getString(mimeTypeIndex));
                track.put("size", cursor.getLong(sizeIndex));
                track.put("uri", contentUri.toString());
                tracks.put(track);
            }
        }

        return tracks;
    }

    private JSONObject buildLibraryPayload(boolean granted, JSONArray tracks) throws JSONException {
        JSONObject payload = new JSONObject();
        payload.put("granted", granted);
        payload.put("tracks", tracks);
        return payload;
    }

    private void play(JSONObject options, CallbackContext callbackContext) {
        if (options == null) {
            callbackContext.error("Missing play options");
            return;
        }

        final String uri = options.optString("uri", null);
        final boolean loop = options.optBoolean("loop", true);

        if (uri == null || uri.isEmpty()) {
            callbackContext.error("Missing track uri");
            return;
        }

        cordova.getThreadPool().execute(() -> {
            try {
                MediaPlayer nextPlayer = new MediaPlayer();
                nextPlayer.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .build()
                );
                nextPlayer.setDataSource(cordova.getContext(), Uri.parse(uri));
                nextPlayer.setLooping(loop);
                nextPlayer.setOnCompletionListener(player -> {
                    currentTrackUri = null;
                    shouldResumeAfterPause = false;
                });
                nextPlayer.prepare();
                nextPlayer.setVolume(volume, volume);

                releasePlayer();

                mediaPlayer = nextPlayer;
                currentTrackUri = uri;
                shouldResumeAfterPause = false;
                mediaPlayer.start();

                callbackContext.success(buildStatus());
            } catch (Exception e) {
                releasePlayer();
                currentTrackUri = null;
                callbackContext.error("Failed to play audio: " + e.getMessage());
            }
        });
    }

    private void pause(CallbackContext callbackContext) {
        if (mediaPlayer != null && mediaPlayer.isPlaying()) {
            mediaPlayer.pause();
        }
        shouldResumeAfterPause = false;
        callbackContext.success(buildStatus());
    }

    private void resume(CallbackContext callbackContext) {
        if (mediaPlayer != null && currentTrackUri != null && !mediaPlayer.isPlaying()) {
            mediaPlayer.start();
        }
        shouldResumeAfterPause = false;
        callbackContext.success(buildStatus());
    }

    private void stop(CallbackContext callbackContext) {
        stopInternal();
        callbackContext.success(buildStatus());
    }

    private void setVolume(float requestedVolume, CallbackContext callbackContext) {
        volume = Math.max(0f, Math.min(1f, requestedVolume));
        if (mediaPlayer != null) {
            mediaPlayer.setVolume(volume, volume);
        }
        callbackContext.success(buildStatus());
    }

    private JSONObject buildStatus() {
        JSONObject status = new JSONObject();
        try {
            status.put("isPlaying", mediaPlayer != null && mediaPlayer.isPlaying());
            status.put("currentTrackUri", currentTrackUri);
            status.put("volume", volume);
        } catch (JSONException ignored) {
        }
        return status;
    }

    private boolean hasReadPermission() {
        return PermissionHelper.hasPermission(this, getReadPermission());
    }

    private String getReadPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return Manifest.permission.READ_MEDIA_AUDIO;
        }
        return Manifest.permission.READ_EXTERNAL_STORAGE;
    }

    private void stopInternal() {
        shouldResumeAfterPause = false;
        currentTrackUri = null;
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
            } catch (IllegalStateException ignored) {
            }
        }
        releasePlayer();
    }

    private void releasePlayer() {
        if (mediaPlayer == null) {
            return;
        }

        try {
            mediaPlayer.release();
        } catch (Exception ignored) {
        }
        mediaPlayer = null;
    }

    @Override
    public void onPause(boolean multitasking) {
        if (mediaPlayer != null && mediaPlayer.isPlaying()) {
            mediaPlayer.pause();
            shouldResumeAfterPause = true;
        }
    }

    @Override
    public void onResume(boolean multitasking) {
        if (shouldResumeAfterPause && mediaPlayer != null && currentTrackUri != null) {
            mediaPlayer.start();
            shouldResumeAfterPause = false;
        }
    }

    @Override
    public void onReset() {
        stopInternal();
    }

    @Override
    public void onDestroy() {
        stopInternal();
    }
}
