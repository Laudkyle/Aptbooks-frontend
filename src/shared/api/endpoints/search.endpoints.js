import { cleanQueryString } from "../query-string.js";

export const searchEndpoint = (qs) => `/search?${cleanQueryString(qs)}`;
