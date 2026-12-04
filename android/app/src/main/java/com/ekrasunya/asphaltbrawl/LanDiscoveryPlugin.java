package com.ekrasunya.asphaltbrawl;

import android.content.Context;
import android.net.wifi.WifiManager;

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

/**
 * Finds an Asphalt Brawl room server on the same Wi-Fi. The server
 * broadcasts a small JSON announcement on UDP port 8788 every second; this
 * listens for one and returns the sender's address, so players do not have
 * to type it.
 */
@CapacitorPlugin(name = "LanDiscovery")
public class LanDiscoveryPlugin extends Plugin {
    private static final int PORT = 8788;

    @PluginMethod
    public void find(PluginCall call) {
        final int timeout = Math.max(500, Math.min(10000, call.getInt("timeout", 3000)));
        new Thread(() -> {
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
                    if (left <= 0) break;
                    socket.setSoTimeout(left);
                    DatagramPacket packet = new DatagramPacket(buf, buf.length);
                    try {
                        socket.receive(packet);
                    } catch (SocketTimeoutException e) {
                        break;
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
                    JSObject ret = new JSObject();
                    ret.put("host", packet.getAddress().getHostAddress());
                    ret.put("port", port);
                    ret.put("name", msg.optString("name", ""));
                    call.resolve(ret);
                    return;
                }
                call.reject("No server found on this Wi-Fi.", "NOT_FOUND");
            } catch (Exception e) {
                call.reject("Could not search the Wi-Fi: " + e.getMessage(), "ERROR");
            } finally {
                if (socket != null) socket.close();
                if (lock != null && lock.isHeld()) lock.release();
            }
        }).start();
    }
}
