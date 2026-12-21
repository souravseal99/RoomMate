import TokenStore from './TokenStore';

const KEY = 'roommate_remembered_session_id';

export default class RememberMeStore {
  static restore() {
    if (TokenStore.hasSession()) return;
    const id = localStorage.getItem(KEY);
    if (id) TokenStore.setSessionId(id);
  }

  static save(remember: boolean) {
    if (remember) localStorage.setItem(KEY, TokenStore.getSessionId());
    else localStorage.removeItem(KEY);
  }

  static clear() {
    localStorage.removeItem(KEY);
    localStorage.removeItem('roommate_session_id');
  }
}
