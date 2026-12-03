import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { captureSource, trackVisitOnce } from "./api";
import { LocaleProvider, useLocaleState } from "./locale";
import {
  AskPage,
  FaqPage,
  HomePage,
  LanguagePage,
  NotFoundPage,
  RequireLocale,
  ScenePage,
  SearchPage,
} from "./pages";
import { PosterPage } from "./PosterPage";
import "./styles.css";

// QR の識別子は最初に取り出して URL から消す
captureSource();

function App() {
  const { locale } = useLocaleState();
  const { pathname } = useLocation();

  useEffect(() => {
    if (locale && pathname !== "/poster") trackVisitOnce(locale);
  }, [locale, pathname]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
      <Route path="/language" element={<LanguagePage />} />
      <Route path="/poster" element={<PosterPage />} />
      <Route path="/" element={<RequireLocale><HomePage /></RequireLocale>} />
      <Route path="/guide/:scene" element={<RequireLocale><ScenePage /></RequireLocale>} />
      <Route path="/faq/:id" element={<RequireLocale><FaqPage /></RequireLocale>} />
      <Route path="/ask" element={<RequireLocale><AskPage /></RequireLocale>} />
      <Route path="/search" element={<RequireLocale><SearchPage /></RequireLocale>} />
      <Route path="*" element={<RequireLocale><NotFoundPage /></RequireLocale>} />
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LocaleProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </LocaleProvider>
  </StrictMode>,
);
