package com.bilgiarenasi.app;

import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && getBridge() != null
                && getBridge().getWebView() != null) {
            getBridge().getWebView().setAutoHandwritingEnabled(false);
        }
    }
}
