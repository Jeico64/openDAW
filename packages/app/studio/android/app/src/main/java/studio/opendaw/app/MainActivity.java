package studio.opendaw.app;

import android.os.Bundle;
import androidx.appcompat.app.AlertDialog;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Bridge bridge = getBridge();
        if (bridge != null) {
            bridge.setWebViewClient(new IsolatedWebViewClient(bridge));
            bridge.reload();
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        new AlertDialog.Builder(this)
            .setTitle("Salir de openDAW")
            .setMessage("¿Salir sin guardar?")
            .setNegativeButton("Cancelar", (dialog, which) -> dialog.dismiss())
            .setPositiveButton("Salir", (dialog, which) -> finish())
            .show();
    }
}
