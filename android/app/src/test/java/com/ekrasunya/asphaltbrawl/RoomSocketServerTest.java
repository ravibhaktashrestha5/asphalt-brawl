package com.ekrasunya.asphaltbrawl;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import org.java_websocket.client.WebSocketClient;
import org.java_websocket.handshake.ServerHandshake;
import org.junit.Test;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

public class RoomSocketServerTest {
    private static int freePort() throws Exception {
        try (ServerSocket s = new ServerSocket(0)) {
            return s.getLocalPort();
        }
    }

    /** Records what the server hands to the game. */
    private static class Recorder implements RoomSocketServer.Listener {
        final BlockingQueue<String> events = new LinkedBlockingQueue<>();

        public void onOpen(String id) { events.add("open " + id); }

        public void onMessage(String id, String text) { events.add("msg " + id + " " + text); }

        public void onClose(String id) { events.add("close " + id); }

        String next() throws InterruptedException {
            String e = events.poll(5, TimeUnit.SECONDS);
            assertNotNull("timed out waiting for a server event", e);
            return e;
        }
    }

    private static class Client extends WebSocketClient {
        final BlockingQueue<String> got = new LinkedBlockingQueue<>();

        Client(int port) throws Exception {
            super(new URI("ws://127.0.0.1:" + port));
        }

        public void onOpen(ServerHandshake h) { }

        public void onMessage(String m) { got.add(m); }

        public void onClose(int code, String reason, boolean remote) { }

        public void onError(Exception ex) { }
    }

    @Test
    public void relaysOpensMessagesAndClosesBetweenSocketsAndTheGame() throws Exception {
        int port = freePort();
        Recorder game = new Recorder();
        RoomSocketServer server = new RoomSocketServer(port, game);
        server.startAndWait(5000);
        try {
            Client a = new Client(port);
            assertTrue(a.connectBlocking(5, TimeUnit.SECONDS));
            assertEquals("open 1", game.next());
            Client b = new Client(port);
            assertTrue(b.connectBlocking(5, TimeUnit.SECONDS));
            assertEquals("open 2", game.next());

            a.send("{\"t\":\"hello\"}");
            assertEquals("msg 1 {\"t\":\"hello\"}", game.next());

            // one call reaches every listed socket, and only those
            server.sendTo(new String[] {"1", "2"}, "{\"t\":\"lobby\"}");
            assertEquals("{\"t\":\"lobby\"}", a.got.poll(5, TimeUnit.SECONDS));
            assertEquals("{\"t\":\"lobby\"}", b.got.poll(5, TimeUnit.SECONDS));
            server.sendTo(new String[] {"2"}, "only-b");
            assertEquals("only-b", b.got.poll(5, TimeUnit.SECONDS));
            assertEquals(null, a.got.poll(300, TimeUnit.MILLISECONDS));

            // an oversized message never reaches the game: the socket is closed
            StringBuilder big = new StringBuilder();
            for (int i = 0; i < 5000; i++) big.append('x');
            a.send(big.toString());
            assertEquals("close 1", game.next());
            assertEquals(1, server.clientCount());
            b.closeBlocking();
            assertEquals("close 2", game.next());
        } finally {
            server.stop(1000);
        }
    }

    @Test
    public void turnsAwaySocketsBeyondTheLimit() throws Exception {
        int port = freePort();
        Recorder game = new Recorder();
        RoomSocketServer server = new RoomSocketServer(port, game, 2);
        server.startAndWait(5000);
        try {
            Client a = new Client(port), b = new Client(port), c = new Client(port);
            assertTrue(a.connectBlocking(5, TimeUnit.SECONDS));
            assertEquals("open 1", game.next());
            assertTrue(b.connectBlocking(5, TimeUnit.SECONDS));
            assertEquals("open 2", game.next());
            c.connectBlocking(5, TimeUnit.SECONDS);
            for (int i = 0; i < 50 && !c.isClosed(); i++) Thread.sleep(100);
            assertTrue("the third socket should be closed", c.isClosed());
            assertEquals(null, game.events.poll(300, TimeUnit.MILLISECONDS));
            assertEquals(2, server.clientCount());
        } finally {
            server.stop(1000);
        }
    }

    @Test
    public void startFailsWhenThePortIsTaken() throws Exception {
        try (ServerSocket taken = new ServerSocket(0)) {
            RoomSocketServer server = new RoomSocketServer(taken.getLocalPort(), new Recorder());
            try {
                server.startAndWait(5000);
                fail("expected the start to fail on a port in use");
            } catch (Exception expected) {
                // reported to the game, which shows it to the player
            } finally {
                server.stop(500);
            }
        }
    }

    @Test
    public void announcesTheRoomCodeAndPort() throws Exception {
        try (DatagramSocket listen = new DatagramSocket(0, InetAddress.getByName("127.0.0.1"))) {
            listen.setSoTimeout(5000);
            LanAnnouncer announcer = new LanAnnouncer(8787, listen.getLocalPort(),
                    Collections.singletonList(InetAddress.getByName("127.0.0.1")));
            announcer.setRoom("GMCP", "Ravi \"R\"", 3);
            announcer.start();
            try {
                byte[] buf = new byte[512];
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                listen.receive(p);
                String text = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                assertEquals("{\"game\":\"asphalt-brawl\",\"port\":8787,\"code\":\"GMCP\",\"name\":\"Ravi \\\"R\\\"\",\"players\":3}", text);
            } finally {
                announcer.stop();
            }
        }
        assertFalse(LanAnnouncer.broadcastAddresses().isEmpty());
    }
}
