import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./app/App";
import "./styles/global.css";
const offline=Boolean(document.documentElement.dataset.previewBase);
const Router=offline?HashRouter:BrowserRouter;
if (offline) {
  function normalizeSectionHash() {
    if (location.hash && !location.hash.startsWith('#/')) {
      history.replaceState(history.state, '', '#/' + location.hash);
    }
  }
  normalizeSectionHash();
  // O HashRouter recebe caminhos válidos inclusive quando a âncora muda sem recarga.
  window.addEventListener('popstate', normalizeSectionHash, { capture: true });
}
if(offline) document.addEventListener("click",event=>{
 if(event.defaultPrevented)return;
 const anchor=(event.target as Element | null)?.closest?.('a[href^="#"]');
 const href=anchor?.getAttribute("href");
 if(href&&!href.startsWith("#/")){const target=document.getElementById(href.slice(1));if(target){event.preventDefault();target.scrollIntoView();if(href==="#main"){target.tabIndex=-1;target.focus();}}}
});
const root = document.getElementById('root')!;
const hashRoute = location.hash.slice(1).split(/[?#]/)[0];
const deepLink = offline && hashRoute && hashRoute !== '/';
const application = (
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);

if (root.hasAttribute('data-prerendered') && !deepLink) {
  ReactDOM.hydrateRoot(root, application);
} else {
  root.removeAttribute('data-prerendered');
  ReactDOM.createRoot(root).render(application);
}
