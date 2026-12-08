import { proxyToApi } from '../_shared/proxy.js';

export function onRequest({ request, env }) {
  return proxyToApi(request, env);
}
