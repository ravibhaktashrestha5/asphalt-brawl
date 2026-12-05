package com.ekrasunya.asphaltbrawl;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

/**
 * Lets this phone host a multiplayer game, so friends on the same Wi-Fi or
 * on this phone's hotspot can join without a computer. Runs the socket
 * server (RoomSocketServer) and the announcement (LanAnnouncer); the room
 * rules themselves run in the game (www/hostroom.js, www/room.js).
 *
 * JS: start({port}) -> {port, ips}; send({ids, data}); announce({code, name, players}); stop().
 * Events: "open" {id}, "message" {id, data}, "close" {id}.
 */
@CapacitorPlugin(name = "RoomHost")
public class RoomHostPlugin extends Plugin {
    private RoomSocketServer server;
    private LanAnnouncer announcer;

    @PluginMethod
    public void start(PluginCall call) {
        final int port = call.getInt("port", 8787);
        new Thread(() -> {
            try {
                stopAll();
                RoomSocketServer s = new RoomSocketServer(port, new RoomSocketServer.Listener() {
                    @Override
                    public void onOpen(String id) {
                        JSObject e = new JSObject();
                        e.put("id", id);
                        notifyListeners("open", e);
                    }

                    @Override
                    public void onMessage(String id, String text) {
                        JSObject e = new JSObject();
                        e.put("id", id);
                        e.put("data", text);
                        notifyListeners("message", e);
                    }

                    @Override
                    public void onClose(String id) {
                        JSObject e = new JSObject();
                        e.put("id", id);
                        notifyListeners("close", e);
                    }
                });
                s.startAndWait(4000);
                LanAnnouncer a = new LanAnnouncer(port);
                a.start();
                synchronized (this) {
                    server = s;
                    announcer = a;
                }
                JSObject ret = new JSObject();
                ret.put("port", port);
                ret.put("ips", new JSArray(LanAnnouncer.localAddresses()));
                call.resolve(ret);
            } catch (Exception e) {
                stopAll();
                call.reject("Could not start the game on this phone: " + e.getMessage(), "START_FAILED");
            }
        }).start();
    }

    @PluginMethod
    public void send(PluginCall call) {
        RoomSocketServer s = server;
        String data = call.getString("data");
        JSArray ids = call.getArray("ids");
        if (s == null || data == null || ids == null) {
            call.resolve();
            return;
        }
        try {
            JSONArray arr = ids;
            String[] list = new String[arr.length()];
            for (int i = 0; i < arr.length(); i++) list[i] = arr.getString(i);
            s.sendTo(list, data);
        } catch (Exception ignored) {
            // a socket that just closed
        }
        call.resolve();
    }

    @PluginMethod
    public void announce(PluginCall call) {
        LanAnnouncer a = announcer;
        if (a != null) a.setRoom(call.getString("code", ""), call.getString("name", ""), call.getInt("players", 0));
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        new Thread(() -> {
            stopAll();
            call.resolve();
        }).start();
    }

    @Override
    protected void handleOnDestroy() {
        stopAll();
    }

    private void stopAll() {
        RoomSocketServer s;
        LanAnnouncer a;
        synchronized (this) {
            s = server;
            a = announcer;
            server = null;
            announcer = null;
        }
        if (a != null) a.stop();
        if (s != null) {
            try {
                s.stop(1000);
            } catch (Exception ignored) {
                // already stopped
            }
        }
    }
}
