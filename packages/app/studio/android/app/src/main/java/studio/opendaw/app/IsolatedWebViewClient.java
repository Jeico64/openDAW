package studio.opendaw.app;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.util.HashMap;
import java.util.Map;

public class IsolatedWebViewClient extends BridgeWebViewClient {
    public IsolatedWebViewClient(Bridge bridge) {
        super(bridge);
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        WebResourceResponse response = super.shouldInterceptRequest(view, request);
        if (response == null) {
            return null;
        }

        Map<String, String> headers = new HashMap<>();
        if (response.getResponseHeaders() != null) {
            headers.putAll(response.getResponseHeaders());
        }
        headers.put("Cross-Origin-Opener-Policy", "same-origin");
        headers.put("Cross-Origin-Embedder-Policy", "credentialless");
        headers.put("Cross-Origin-Resource-Policy", "same-origin");

        String path = request.getUrl().getPath();
        String mimeType = response.getMimeType();
        if (path != null && path.endsWith(".wasm")) {
            mimeType = "application/wasm";
        } else if (path != null && path.endsWith(".wasm.br")) {
            mimeType = "application/wasm";
            headers.put("Content-Encoding", "br");
        }

        return new WebResourceResponse(
            mimeType,
            response.getEncoding(),
            response.getStatusCode(),
            response.getReasonPhrase(),
            headers,
            response.getData()
        );
    }
}
