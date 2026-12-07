package com.nodechat.aluguel;

import android.content.Context;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Diálogo de impressão do Android para a página atual do WebView (lado web:
 * {@code src/plataforma/impressao.ts}).
 *
 * {@code window.print()} não faz nada no WebView do Android. Este plugin entrega o conteúdo do
 * próprio WebView ao {@link PrintManager}: o WebView pagina com o CSS de impressão do app
 * ({@code @media print}, {@code @page size: A4}), sem cabeçalho nem rodapé de navegador, e o
 * diálogo do sistema já oferece impressora e "Salvar como PDF".
 *
 * A chamada só responde ao JavaScript quando o diálogo fecha (impresso, salvo ou cancelado),
 * no {@code onFinish} do adaptador: a tela "Deu tudo certo?" aparece depois, como no navegador,
 * onde {@code window.print()} bloqueia até o diálogo fechar.
 */
@CapacitorPlugin(name = "Impressao")
public class ImpressaoPlugin extends Plugin {

    @PluginMethod
    public void imprimir(PluginCall call) {
        String nomeDoArquivo = call.getString("nomeDoArquivo", "Contrato");
        getActivity()
            .runOnUiThread(() -> {
                try {
                    WebView webView = getBridge().getWebView();
                    PrintManager printManager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                    PrintDocumentAdapter adaptador = new AvisaAoTerminar(webView.createPrintDocumentAdapter(nomeDoArquivo), call);
                    // A4 já escolhido no diálogo: é o papel do CSS (`@page { size: A4 }`).
                    PrintAttributes atributos = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                    printManager.print(nomeDoArquivo, adaptador, atributos);
                } catch (RuntimeException erro) {
                    call.reject("Não foi possível abrir a impressão.", erro);
                }
            });
    }

    /** Repassa tudo ao adaptador do WebView e responde ao JavaScript quando o diálogo fecha. */
    private static final class AvisaAoTerminar extends PrintDocumentAdapter {

        private final PrintDocumentAdapter original;
        private final PluginCall call;

        AvisaAoTerminar(PrintDocumentAdapter original, PluginCall call) {
            this.original = original;
            this.call = call;
        }

        @Override
        public void onStart() {
            original.onStart();
        }

        @Override
        public void onLayout(
            PrintAttributes antigos,
            PrintAttributes novos,
            CancellationSignal cancelamento,
            LayoutResultCallback retorno,
            Bundle extras
        ) {
            original.onLayout(antigos, novos, cancelamento, retorno, extras);
        }

        @Override
        public void onWrite(PageRange[] paginas, ParcelFileDescriptor destino, CancellationSignal cancelamento, WriteResultCallback retorno) {
            original.onWrite(paginas, destino, cancelamento, retorno);
        }

        @Override
        public void onFinish() {
            original.onFinish();
            call.resolve();
        }
    }
}
