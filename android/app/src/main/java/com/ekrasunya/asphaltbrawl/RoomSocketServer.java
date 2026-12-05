package com.ekrasunya.asphaltbrawl;

import org.java_websocket.WebSocket;
import org.java_websocket.drafts.Draft;
import org.java_websocket.drafts.Draft_6455;
import org.java_websocket.extensions.IExtension;
import org.java_websocket.framing.CloseFrame;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.protocols.IProtocol;
import org.java_websocket.protocols.Protocol;
import org.java_websocket.server.WebSocketServer;

import java.net.InetSocketAddress;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * The WebSocket server a phone runs when it hosts a game. It only moves text:
 * every socket gets an id, and opens, messages and closes are handed to the
 * listener (the game's room logic); the game answers with sendTo(ids, text).
 * Plain Java, so it is unit tested on the JVM.
 */
public class RoomSocketServer extends WebSocketServer {
    public interface Listener {
        void onOpen(String id);
        void onMessage(String id, String text);
        void onClose(String id);
    }

    // The same limit as the computer server's maxPayload. The draft enforces it
    // while a frame (or a run of fragments) is read, before it is buffered, and
    // closes the socket with 1009 when it is exceeded.
    static final int MAX_MESSAGE = 4096;
    // Eight riders and a few spare sockets for phones reconnecting.
    static final int MAX_CLIENTS = 16;

    private final Listener listener;
    private final int maxClients;
    private final Map<String, WebSocket> sockets = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(1);
    private final CountDownLatch ready = new CountDownLatch(1);
    private volatile Exception startError;

    public RoomSocketServer(int port, Listener listener) {
        this(port, listener, MAX_CLIENTS);
    }

    RoomSocketServer(int port, Listener listener, int maxClients) {
        super(new InetSocketAddress(port), limitedDrafts());
        this.listener = listener;
        this.maxClients = maxClients;
        setReuseAddr(true);
        setTcpNoDelay(true);
        setConnectionLostTimeout(20);   // drop phones that left the network
    }

    private static List<Draft> limitedDrafts() {
        List<IExtension> ext = Collections.emptyList();
        List<IProtocol> proto = Collections.singletonList(new Protocol(""));
        return Collections.singletonList(new Draft_6455(ext, proto, MAX_MESSAGE));
    }

    /** Starts listening; throws if the port cannot be opened within the wait. */
    public void startAndWait(long millis) throws Exception {
        start();
        if (!ready.await(millis, TimeUnit.MILLISECONDS)) throw new Exception("The game server did not start in time.");
        if (startError != null) throw startError;
    }

    public void sendTo(String[] ids, String text) {
        for (String id : ids) {
            WebSocket ws = sockets.get(id);
            if (ws != null && ws.isOpen()) ws.send(text);
        }
    }

    public int clientCount() {
        return sockets.size();
    }

    @Override
    public void onStart() {
        ready.countDown();
    }

    @Override
    public void onOpen(WebSocket conn, ClientHandshake handshake) {
        if (sockets.size() >= maxClients) {
            conn.close(CloseFrame.TRY_AGAIN_LATER, "The game is full.");
            return;                        // no id, so the game never hears of it
        }
        String id = String.valueOf(nextId.getAndIncrement());
        conn.setAttachment(id);
        sockets.put(id, conn);
        listener.onOpen(id);
    }

    @Override
    public void onMessage(WebSocket conn, String message) {
        String id = conn.getAttachment();
        if (id == null || message.length() > MAX_MESSAGE) return;
        listener.onMessage(id, message);
    }

    @Override
    public void onClose(WebSocket conn, int code, String reason, boolean remote) {
        String id = conn.getAttachment();
        if (id != null && sockets.remove(id) != null) listener.onClose(id);
    }

    @Override
    public void onError(WebSocket conn, Exception ex) {
        if (conn == null) {
            // the server itself failed, for example the port is in use
            startError = ex;
            ready.countDown();
        }
    }
}
