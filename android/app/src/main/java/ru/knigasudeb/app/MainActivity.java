package ru.knigasudeb.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(AppUpdatesPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
