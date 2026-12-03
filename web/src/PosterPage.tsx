import { SRC_PATTERN } from "@fdg/shared";
import { Printer, Utensils } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";

/**
 * 共通QRの掲示物ページ（運営・飲食店向け／日本語）。
 * 店舗ごとの専用ページは作らず、識別用の src を付けた同じURLを QR にする。
 * /poster?src=store-a でも開ける。
 */
export function PosterPage() {
  const initial = new URLSearchParams(window.location.search).get("src") ?? "store-a";
  const [src, setSrc] = useState(initial);
  const [baseUrl, setBaseUrl] = useState(window.location.origin);
  const [svg, setSvg] = useState("");

  const validSrc = SRC_PATTERN.test(src);
  const target = useMemo(() => {
    try {
      const url = new URL(baseUrl);
      if (validSrc) url.searchParams.set("src", src);
      return url.toString();
    } catch {
      return "";
    }
  }, [baseUrl, src, validSrc]);

  useEffect(() => {
    document.documentElement.lang = "ja";
    if (!target) return setSvg("");
    QRCode.toString(target, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#22201C", light: "#FFFFFF" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [target]);

  return (
    <div className="poster-page">
      <section className="poster-controls no-print">
        <h1>共通QR 掲示物の作成</h1>
        <p className="muted small">
          店舗の承認を得た場所・期間でのみ掲示してください。識別子は QR 経由のアクセス数を数えるためだけに使い、店舗固有の情報は表示しません。
        </p>
        <label>
          識別子（英小文字・数字・ハイフン、32文字まで）
          <input value={src} onChange={(e) => setSrc(e.target.value.trim())} placeholder="store-a" />
        </label>
        {!validSrc && <p className="error small">識別子の形式が正しくありません（QRには付けません）。</p>}
        <label>
          公開URL
          <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value.trim())} />
        </label>
        <p className="muted tiny break">{target}</p>
        <button className="btn btn-primary" onClick={() => window.print()} disabled={!svg}>
          <Printer size={18} aria-hidden /> 印刷する
        </button>
      </section>

      <section className="poster" aria-label="掲示物プレビュー">
        <div className="poster-band">
          <span className="brand-mark"><Utensils size={18} aria-hidden /></span>
          Fukuoka Dining Guide
        </div>
        <div className="poster-heads">
          <p lang="ko">식당 이용 방법</p>
          <p lang="zh-Hant-TW">餐廳使用指南</p>
          <p lang="en">How restaurants work in Japan</p>
        </div>
        <div className="poster-qr" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="poster-subs">
          <p lang="ko">QR을 스캔하면 한국어로 확인할 수 있어요</p>
          <p lang="zh-Hant-TW">掃描 QR 碼，即可用中文確認</p>
          <p lang="en">Scan to read in English</p>
        </div>
        <p className="poster-ja" lang="ja">飲食店の使い方（多言語案内）／ アプリのインストール不要</p>
        <p className="poster-langs">한국어 · 繁體中文 · English</p>
      </section>
    </div>
  );
}
