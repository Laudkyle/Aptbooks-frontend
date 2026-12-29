const pathOf = (url) => String(url).split('?')[0];

/**
 * Stands in for the real http client while a tutorial plays. Every request is
 * answered here from sample data, so a tutorial cannot read or change the
 * user's books. Routes are { method, path, reply }; the first match wins.
 */
export function createPracticeHttp(routes) {
  const answer = async (method, url, body) => {
    const path = pathOf(url);
    for (const route of routes) {
      if (route.method !== method) continue;
      if (pathOf(route.path) === path) return { status: 200, headers: {}, data: route.reply(body, url) };
    }
    // Side panels may ask for lists the script does not cover: those are empty,
    // whether the page reads the reply itself or its `data`.
    if (method === 'get') return { status: 200, headers: {}, data: Object.assign([], { data: [] }) };
    throw new Error('This action is not part of the tutorial.');
  };

  return {
    get: (url) => answer('get', url),
    post: (url, body) => answer('post', url, body),
    put: (url, body) => answer('put', url, body),
    patch: (url, body) => answer('patch', url, body),
    delete: (url, options) => answer('delete', url, options?.data)
  };
}
