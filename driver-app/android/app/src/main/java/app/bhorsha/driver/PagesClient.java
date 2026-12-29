package app.bhorsha.driver;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Map;

/**
 * Opens each page of the app at its own address. Capacitor expects an app with a single page and
 * answers /login/ or /account/ with the first page; the static export has an index.html in every
 * folder.
 */
class PagesClient extends BridgeWebViewClient {

    private final String host;

    PagesClient(Bridge bridge) {
        super(bridge);
        host = bridge.getHost();
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri page = pageOf(request.getUrl());
        return super.shouldInterceptRequest(view, page == null ? request : new PageRequest(request, page));
    }

    /** The file of a page address, or null for anything else: a file, the first page, another server. */
    private Uri pageOf(Uri url) {
        String path = url.getPath();
        String last = url.getLastPathSegment();
        if (!host.equals(url.getHost()) || path == null || last == null || last.contains(".") || path.startsWith("/_")) {
            return null;
        }
        return url.buildUpon().path(path + (path.endsWith("/") ? "" : "/") + "index.html").build();
    }

    /** The same request for another address. */
    private static class PageRequest implements WebResourceRequest {

        private final WebResourceRequest request;
        private final Uri url;

        PageRequest(WebResourceRequest request, Uri url) {
            this.request = request;
            this.url = url;
        }

        @Override
        public Uri getUrl() {
            return url;
        }

        @Override
        public boolean isForMainFrame() {
            return request.isForMainFrame();
        }

        @Override
        public boolean isRedirect() {
            return request.isRedirect();
        }

        @Override
        public boolean hasGesture() {
            return request.hasGesture();
        }

        @Override
        public String getMethod() {
            return request.getMethod();
        }

        @Override
        public Map<String, String> getRequestHeaders() {
            return request.getRequestHeaders();
        }
    }
}
