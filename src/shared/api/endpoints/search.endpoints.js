export const searchEndpoint = (qs) => `/search?${new URLSearchParams(qs ?? {}).toString()}`;
