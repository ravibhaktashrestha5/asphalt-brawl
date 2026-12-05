package com.ekrasunya.asphaltbrawl;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugin that finds a room server on the same Wi-Fi.
        registerPlugin(LanDiscoveryPlugin.class);
        // Local plugin that lets this phone host a game itself.
        registerPlugin(RoomHostPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
