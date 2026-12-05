package com.ekrasunya.asphaltbrawl;

import android.content.Context;
import android.net.wifi.WifiManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetSocketAddress;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Finds an Asphalt Brawl game on the same Wi-Fi or hotspot: a room server on
 * a computer, or a phone hosting one (RoomHostPlugin). The server
 * broadcasts a small JSON announcement on UDP port 8788 every second; this
 * listens for them and returns the senders' addresses, so players do not
 * have to type one. find() returns the first game heard; scan() lists every
 * game heard during the timeout.
 */
@CapacitorPlugin(name = "LanDiscovery")
public class LanDiscoveryPlugin extends Plugin {
    private static final int PORT = 8788;

    /** Called for each announcement heard; return true to stop listening. */
    private interface Heard {
        boolean on(JSObject game);
    }

    @PluginMethod
    public void find(PluginCall call) {
        final int timeout = Math.max(500, Math.min(10000, call.getInt("timeout", 3000)));
        new Thread(() -> {
            final JSObject[] first = { null };
            try {
                listen(timeout, g -> { first[0] = g; return true; });
            } catch (Exception e) {
                call.reject("Could not search the Wi-Fi: " + e.getMessage(), "ERROR");
                return;
            }
            if (first[0] != null) call.resolve(first[0]);
            else call.reject("No server found on this Wi-Fi.", "NOT_FOUND");
        }).start();
    }

    @PluginMethod
    public void scan(PluginCall call) {
        final int timeout = Math.max(500, Math.min(10000, call.getInt("timeout", 2500)));
        new Thread(() -> {
            final Map<String, JSObject> games = new LinkedHashMap<>();
            try {
                listen(timeout, g -> {
                    games.put(g.getString("host") + ":" + g.getInteger("port", 8787) + "/" + g.getString("code", ""), g);
                    return games.size() >= 16;
                });
            } catch (Exception e) {
                call.reject("Could not search the Wi-Fi: " + e.getMessage(), "ERROR");
                return;
            }
            JSArray list = new JSArray();
            for (JSObject g : games.values()) list.put(g);
            JSObject ret = new JSObject();
            ret.put("games", list);
            call.resolve(ret);
        }).start();
    }

    private void listen(int timeout, Heard heard) throws Exception {
        WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        WifiManager.MulticastLock lock = null;
        DatagramSocket socket = null;
        try {
            if (wifi != null) {
                lock = wifi.createMulticastLock("asphalt-brawl-discovery");
                lock.setReferenceCounted(false);
                lock.acquire();
            }
            socket = new DatagramSocket(null);
            socket.setReuseAddress(true);
            socket.setBroadcast(true);
            socket.bind(new InetSocketAddress(PORT));
            long until = System.currentTimeMillis() + timeout;
            byte[] buf = new byte[512];
            while (true) {
                int left = (int) (until - System.currentTimeMillis());
                if (left <= 0) return;
                socket.setSoTimeout(left);
                DatagramPacket packet = new DatagramPacket(buf, buf.length);
                try {
                    socket.receive(packet);
                } catch (SocketTimeoutException e) {
                    return;
                }
                String text = new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8);
                JSONObject msg;
                try {
                    msg = new JSONObject(text);
                } catch (Exception e) {
                    continue;
                }
                if (!"asphalt-brawl".equals(msg.optString("game"))) continue;
                int port = msg.optInt("port", 8787);
                if (port < 1 || port > 65535) continue;
                JSObject g = new JSObject();
                g.put("host", packet.getAddress().getHostAddress());
                g.put("port", port);
                g.put("name", msg.optString("name", ""));
                g.put("code", msg.optString("code", ""));      // set when a phone hosts the game
                g.put("players", msg.optInt("players", 0));
                if (heard.on(g)) return;
            }
        } finally {
            if (socket != null) socket.close();
            if (lock != null && lock.isHeld()) lock.release();
        }
    }
}
