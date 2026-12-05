package com.ekrasunya.asphaltbrawl;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Announces a hosted game once a second on UDP 8788, on every network the
 * phone is on: its Wi-Fi and, when it is sharing a hotspot, the hotspot.
 * Phones searching for a game (LanDiscoveryPlugin) hear it and fill in the
 * address and room code. Same message format as the computer's room server.
 */
public class LanAnnouncer {
    public static final int PORT = 8788;

    private final int gamePort;
    private final int announcePort;
    private final List<InetAddress> extraTargets;
    private volatile String code = "";
    private volatile String name = "";
    private volatile int players = 0;
    private volatile boolean running;
    private Thread thread;

    public LanAnnouncer(int gamePort) {
        this(gamePort, PORT, Collections.emptyList());
    }

    /** For tests: announce on another port and to extra addresses. */
    LanAnnouncer(int gamePort, int announcePort, List<InetAddress> extraTargets) {
        this.gamePort = gamePort;
        this.announcePort = announcePort;
        this.extraTargets = extraTargets;
    }

    public void setRoom(String code, String name) {
        setRoom(code, name, 0);
    }

    public void setRoom(String code, String name, int players) {
        this.code = code == null ? "" : code;
        this.name = name == null ? "" : name;
        this.players = Math.max(0, players);
    }

    // Built by hand: Android's org.json is not available in JVM unit tests.
    String message() {
        return "{\"game\":\"asphalt-brawl\",\"port\":" + gamePort + ",\"code\":" + quote(code) + ",\"name\":" + quote(name) + ",\"players\":" + players + "}";
    }

    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }

    public synchronized void start() {
        if (running) return;
        running = true;
        thread = new Thread(() -> {
            try (DatagramSocket socket = new DatagramSocket()) {
                socket.setBroadcast(true);
                while (running) {
                    byte[] data = message().getBytes(StandardCharsets.UTF_8);
                    Set<InetAddress> targets = new LinkedHashSet<>(broadcastAddresses());
                    targets.addAll(extraTargets);
                    for (InetAddress to : targets) {
                        try {
                            socket.send(new DatagramPacket(data, data.length, to, announcePort));
                        } catch (Exception ignored) {
                            // a network that went away; try the others
                        }
                    }
                    try {
                        Thread.sleep(1000);
                    } catch (InterruptedException e) {
                        return;
                    }
                }
            } catch (Exception ignored) {
                // no network at all: nothing to announce on
            }
        }, "asphalt-brawl-announce");
        thread.setDaemon(true);
        thread.start();
    }

    public synchronized void stop() {
        running = false;
        if (thread != null) thread.interrupt();
        thread = null;
    }

    /** The broadcast address of every IPv4 network this phone is on, plus the global one. */
    static List<InetAddress> broadcastAddresses() {
        List<InetAddress> out = new ArrayList<>();
        try {
            out.add(InetAddress.getByName("255.255.255.255"));
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    if (ia.getAddress() instanceof Inet4Address && ia.getBroadcast() != null) out.add(ia.getBroadcast());
                }
            }
        } catch (Exception ignored) {
            // keep what we have
        }
        return out;
    }

    /** This phone's IPv4 addresses on its networks, for typing in by hand. */
    static List<String> localAddresses() {
        List<String> out = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    InetAddress a = ia.getAddress();
                    if (a instanceof Inet4Address && ia.getBroadcast() != null) out.add(a.getHostAddress());
                }
            }
        } catch (Exception ignored) {
            // none
        }
        return out;
    }
}
