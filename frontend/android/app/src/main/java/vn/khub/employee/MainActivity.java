package vn.khub.employee;
import android.os.Bundle;
import android.animation.ValueAnimator;
import android.graphics.Color;
import android.graphics.Typeface;
import android.provider.Settings;
import android.view.View;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.view.animation.AccelerateDecelerateInterpolator;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.getcapacitor.BridgeWebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.Button;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;

public class MainActivity extends BridgeActivity {
    private LinearLayout loadError;
    private boolean pageLoaded = false;
    private boolean pageFailed = false;
    @Override public void onCreate(Bundle state) {
        registerPlugin(KHubWifiPlugin.class);
        super.onCreate(state);
        getBridge().addWebViewListener(new WebViewListener() {
            @Override public void onPageStarted(WebView view) { pageLoaded = false; pageFailed = false; }
            @Override public void onPageLoaded(WebView view) {
                if (pageFailed) return;
                pageLoaded = true;
                if (loadError != null && loadError.getParent() != null) ((ViewGroup)loadError.getParent()).removeView(loadError);
                loadError = null;
            }

        });
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame()) { pageFailed = true; showConnectionError(); }
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                super.onReceivedHttpError(view, request, response);
                if (request.isForMainFrame() && response.getStatusCode() >= 400) { pageFailed = true; showConnectionError(); }
            }
        });
        // The bridge starts navigation inside super.onCreate. Restart it after replacing its client.
        getBridge().getWebView().stopLoading();
        getBridge().getWebView().loadUrl(getBridge().getAppUrl());
        getBridge().getWebView().postDelayed(() -> { if (!pageLoaded) showConnectionError(); }, 20000);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_AUTHENTICATION)) {
            WebSettingsCompat.setWebAuthenticationSupport(getBridge().getWebView().getSettings(), WebSettingsCompat.WEB_AUTHENTICATION_SUPPORT_FOR_APP);
        }
        if (state == null) showFoldIntro();
    }
    private void showConnectionError() {
        runOnUiThread(() -> {
            if (loadError != null) return;
            loadError = new LinearLayout(this);
            loadError.setOrientation(LinearLayout.VERTICAL); loadError.setGravity(Gravity.CENTER);
            loadError.setPadding(40,40,40,40); loadError.setBackgroundColor(Color.WHITE);
            TextView title = new TextView(this); title.setText("Chưa kết nối được KHub"); title.setTextSize(22); title.setTextColor(Color.rgb(244,119,50));
            loadError.addView(title);
            TextView detail = new TextView(this); detail.setText("Kiểm tra kết nối mạng. Với bản demo, mở API và máy chủ demo trên máy tính rồi chạy lại kết nối ADB."); detail.setTextSize(15); detail.setGravity(Gravity.CENTER);
            loadError.addView(detail);
            Button retry = new Button(this); retry.setText("Thử lại");
            retry.setOnClickListener(v -> { ((ViewGroup)loadError.getParent()).removeView(loadError); loadError = null; pageLoaded = false; getBridge().getWebView().reload(); getBridge().getWebView().postDelayed(() -> {if (!pageLoaded) showConnectionError();},20000); });
            loadError.addView(retry); addContentView(loadError,new FrameLayout.LayoutParams(-1,-1));
        });
    }
    private void showFoldIntro() {
        FrameLayout overlay = new FrameLayout(this);
        overlay.setBackgroundColor(Color.WHITE);
        overlay.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        addContentView(overlay, new FrameLayout.LayoutParams(-1,-1));
        LinearLayout mark = new LinearLayout(this);
        mark.setOrientation(LinearLayout.VERTICAL);
        mark.setGravity(Gravity.CENTER);
        TextView brand = new TextView(this);
        brand.setText("KHub HRM");
        brand.setTextColor(Color.rgb(244,119,50));
        brand.setTextSize(38);
        brand.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));
        brand.setLetterSpacing(-.035f);
        mark.addView(brand);
        TextView tagline = new TextView(this);
        tagline.setText("Quản lý nhân sự F&B");
        tagline.setTextColor(Color.rgb(122,125,130));
        tagline.setTextSize(15);
        mark.addView(tagline);
        overlay.addView(mark,new FrameLayout.LayoutParams((int)(300*getResources().getDisplayMetrics().density),-2,Gravity.CENTER));
        overlay.post(()->mark.setTranslationY(overlay.getHeight()*.025f));
        if (Settings.Global.getFloat(getContentResolver(),Settings.Global.ANIMATOR_DURATION_SCALE,1f)==0f) {
            overlay.post(()->((ViewGroup)overlay.getParent()).removeView(overlay));return;
        }
        overlay.postDelayed(()->{
            View[] folds=new View[6];
            int width=overlay.getWidth();
            for(int i=0;i<6;i++) {
                View panel=new View(this);
                panel.setBackgroundColor(i%2==0?Color.WHITE:Color.rgb(250,246,242));
                FrameLayout.LayoutParams params=new FrameLayout.LayoutParams((int)Math.ceil(width/6f)+1,-1);
                params.leftMargin=i*width/6;
                overlay.addView(panel,params);
                panel.setPivotX(i%2==0?0:params.width);
                panel.setCameraDistance(12000*getResources().getDisplayMetrics().density);
                folds[i]=panel;
            }
            mark.bringToFront();
            ValueAnimator animator=ValueAnimator.ofFloat(0,1);
            animator.setDuration(850);
            animator.setInterpolator(new AccelerateDecelerateInterpolator());
            animator.addUpdateListener(v->{
                float progress=(float)v.getAnimatedValue();
                overlay.setBackgroundColor(Color.TRANSPARENT);
                for(int i=0;i<6;i++) {
                    float local=Math.max(0,Math.min(1,(progress-i*.045f)/.77f));
                    folds[i].setRotationY((i%2==0?-90:90)*local);
                    folds[i].setAlpha(1-local);
                }
                mark.setAlpha(1-progress);
                mark.setScaleX(1-.15f*progress);mark.setScaleY(1-.15f*progress);
            });
            animator.addListener(new android.animation.AnimatorListenerAdapter(){
                @Override public void onAnimationEnd(android.animation.Animator animation){if(overlay.getParent()!=null)((ViewGroup)overlay.getParent()).removeView(overlay);}
            });
            animator.start();
        },900);
    }
}
