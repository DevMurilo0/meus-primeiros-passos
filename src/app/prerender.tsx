import { renderToString } from 'react-dom/server';
import { Router, createPath } from 'react-router-dom';
import App from './App';
import { withAssetBase } from '../shared/public-assets';

export function renderHome(base: string) {
  return withAssetBase(base, () => renderToString(
    <Router location="/" navigator={{
      createHref: path => '#' + (typeof path === 'string' ? path : createPath(path)),
      go() {},
      push() {},
      replace() {},
    }}>
      <App />
    </Router>,
  ));
}
