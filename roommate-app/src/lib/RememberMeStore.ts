import TokenStore from './TokenStore';

const REMEMBERED_SESSION_KEY = 'roommate_remembered_session_id';

export default class RememberMeStore {
  static restore(): void {
    if (TokenStore.hasSession()) return;
    const rememberedSessionId = localStorage.getItem(REMEMBERED_SESSION_KEY);
    if (rememberedSessionId) {
      TokenStore.setSessionId(rememberedSessionId);
    }
  }

  static save(shouldRemember: boolean): void {
    if (shouldRemember) {
      localStorage.setItem(REMEMBERED_SESSION_KEY, TokenStore.getSessionId());
    } else {
      localStorage.removeItem(REMEMBERED_SESSION_KEY);
    }
  }

  static clear(): void {
    localStorage.removeItem(REMEMBERED_SESSION_KEY);
    localStorage.removeItem(TokenStore.SESSION_KEY);
  }
}
