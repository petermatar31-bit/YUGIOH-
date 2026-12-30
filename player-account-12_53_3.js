(function () {
  'use strict';

  var SUPABASE_URL = 'https://qvoypeqhowhnknleancs.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Tjw_90WZ3OY6a9D10OcPmA_aL1axCzp';
  var client = null;
  var currentSession = null;

  function escapeText(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function render(html) {
    if (typeof window.shell === 'function') {
      window.shell(html);
      return;
    }
    var host = document.getElementById('shellScreen');
    if (host) {
      host.innerHTML = html;
      var gameShell = document.getElementById('gameShell');
      if (gameShell) gameShell.style.display = 'flex';
    }
  }

  function message(text, isError) {
    var node = document.getElementById('yrdAccountMessage');
    if (!node) return;
    node.textContent = text;
    node.style.color = isError ? '#ff9b9b' : '#9ee7bd';
  }

  function baseStyles() {
    return '<style>' +
      '.yrd-account{max-width:520px;width:100%;margin:0 auto;padding:clamp(16px,4vw,28px);color:#edf5ff}' +
      '.yrd-account .eyebrow{color:#7edcff;letter-spacing:.12em;font-size:11px;font-weight:800}' +
      '.yrd-account h2{color:#f5d98e;margin:8px 0 10px;font-size:clamp(22px,5vw,30px)}' +
      '.yrd-account p{color:#c4d5e5;line-height:1.5;font-size:13px}' +
      '.yrd-account label{display:block;color:#b9d4e6;font-size:12px;margin:12px 0 5px}' +
      '.yrd-account input{width:100%;box-sizing:border-box;border:1px solid #47718b;background:#07182a;color:#fff;border-radius:9px;padding:12px;font:inherit;font-size:15px}' +
      '.yrd-account .yrd-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}' +
      '.yrd-account button{border:1px solid #6bb9d5;background:#0c2940;color:#eaf8ff;border-radius:9px;padding:11px 15px;font-weight:800;min-height:42px}' +
      '.yrd-account button.primary{background:#b99145;color:#101522;border-color:#e5c77d}' +
      '.yrd-account button:disabled{opacity:.55}' +
      '.yrd-account .yrd-card{background:#07182a;border:1px solid #47718b;border-radius:13px;padding:15px;margin-top:14px}' +
      '.yrd-account .yrd-tag{font-size:22px;color:#f5d98e;font-weight:900;letter-spacing:.04em;overflow-wrap:anywhere}' +
      '.yrd-account .yrd-note{font-size:11px;color:#9eb8cb}' +
      '.yrd-account .yrd-message{min-height:20px;font-size:12px;margin-top:10px}' +
      '</style>';
  }

  function showAuth(mode, notice) {
    var isSignup = mode === 'signup';
    render(baseStyles() +
      '<section class="yrd-account">' +
        '<div class="eyebrow">YUGIOH REALISTIC DUEL · ONLINE</div>' +
        '<h2>Player Account</h2>' +
        '<p>Create an account to reserve your player identity and prepare cloud saves. Use an email address you can access. Never share your password.</p>' +
        '<div class="yrd-actions">' +
          '<button type="button" id="yrdModeLogin" ' + (!isSignup ? 'class="primary"' : '') + '>LOG IN</button>' +
          '<button type="button" id="yrdModeSignup" ' + (isSignup ? 'class="primary"' : '') + '>CREATE ACCOUNT</button>' +
        '</div>' +
        '<form id="yrdAccountForm" class="yrd-card">' +
          (isSignup ? '<label for="yrdDisplayName">Player name</label><input id="yrdDisplayName" name="displayName" maxlength="24" minlength="1" autocomplete="nickname" required placeholder="Your duelist name">' : '') +
          '<label for="yrdEmail">Email</label><input id="yrdEmail" name="email" type="email" autocomplete="email" required placeholder="you@example.com">' +
          '<label for="yrdPassword">Password</label><input id="yrdPassword" name="password" type="password" minlength="8" autocomplete="' + (isSignup ? 'new-password' : 'current-password') + '" required placeholder="At least 8 characters">' +
          '<div class="yrd-actions"><button class="primary" id="yrdSubmit" type="submit">' + (isSignup ? 'CREATE PLAYER ACCOUNT' : 'LOG IN') + '</button></div>' +
          '<div id="yrdAccountMessage" class="yrd-message" role="status" aria-live="polite">' + escapeText(notice || '') + '</div>' +
        '</form>' +
        '<p class="yrd-note">Account creation is separate from online duels. Ranked matchmaking is not active yet.</p>' +
        '<div class="yrd-actions"><button type="button" id="yrdBackMenu">BACK TO MENU</button></div>' +
      '</section>');

    document.getElementById('yrdModeLogin').addEventListener('click', function () { showAuth('login', ''); });
    document.getElementById('yrdModeSignup').addEventListener('click', function () { showAuth('signup', ''); });
    document.getElementById('yrdBackMenu').addEventListener('click', function () {
      if (typeof window.showMainMenu === 'function') window.showMainMenu();
    });

    document.getElementById('yrdAccountForm').addEventListener('submit', async function (event) {
      event.preventDefault();
      var submit = document.getElementById('yrdSubmit');
      var email = document.getElementById('yrdEmail').value.trim();
      var password = document.getElementById('yrdPassword').value;
      var displayName = isSignup ? document.getElementById('yrdDisplayName').value.trim() : '';
      if (isSignup && (!displayName || displayName.length > 24)) {
        message('Player name must be between 1 and 24 characters.', true);
        return;
      }
      submit.disabled = true;
      message(isSignup ? 'Creating your account…' : 'Logging in…', false);
      try {
        var result;
        if (isSignup) {
          result = await client.auth.signUp({
            email: email,
            password: password,
            options: { data: { display_name: displayName } }
          });
          if (result.error) throw result.error;
          try { localStorage.setItem('yrd_account_seen_v1', '1'); } catch (storageError) {}
          if (result.data.session) {
            currentSession = result.data.session;
            await showProfile('Account created successfully.');
          } else {
            showAuth('login', 'Account created. Check your email for a confirmation link, then log in.');
          }
        } else {
          result = await client.auth.signInWithPassword({ email: email, password: password });
          if (result.error) throw result.error;
          try { localStorage.setItem('yrd_account_seen_v1', '1'); } catch (storageError) {}
          currentSession = result.data.session;
          await showProfile('Welcome back.');
        }
      } catch (error) {
        message(error && error.message ? error.message : 'Account request failed. Please try again.', true);
        submit.disabled = false;
      }
    });
  }

  async function showProfile(notice) {
    if (!currentSession || !currentSession.user) {
      showAuth('login', notice || '');
      return;
    }
    var user = currentSession.user;
    var profile = null;
    var profileError = null;
    try {
      var response = await client.from('player_profiles')
        .select('player_tag, display_name')
        .eq('user_id', user.id)
        .maybeSingle();
      profile = response.data;
      profileError = response.error;
    } catch (error) {
      profileError = error;
    }

    render(baseStyles() +
      '<section class="yrd-account">' +
        '<div class="eyebrow">YUGIOH REALISTIC DUEL · ONLINE</div>' +
        '<h2>Player Account</h2>' +
        '<p>Signed in as <b>' + escapeText(user.email || 'Player') + '</b></p>' +
        '<div class="yrd-card">' +
          '<div class="yrd-note">YOUR UNIQUE PLAYER TAG</div>' +
          '<div class="yrd-tag">' + escapeText(profile && profile.player_tag ? profile.player_tag : 'Preparing…') + '</div>' +
          '<p class="yrd-note">Player names can be changed. Your unique player tag identifies this account.</p>' +
        '</div>' +
        '<form id="yrdProfileForm" class="yrd-card">' +
          '<label for="yrdNewDisplayName">Display name</label>' +
          '<input id="yrdNewDisplayName" maxlength="24" minlength="1" required value="' + escapeText(profile && profile.display_name ? profile.display_name : 'Player') + '">' +
          '<div class="yrd-actions"><button class="primary" type="submit" id="yrdSaveName">SAVE NAME</button></div>' +
          '<div id="yrdAccountMessage" class="yrd-message" role="status" aria-live="polite">' + escapeText(notice || (profileError ? 'Your profile is still being prepared. Reopen this screen shortly.' : 'Account is ready.')) + '</div>' +
        '</form>' +
        '<div class="yrd-card"><b>Cloud saves</b><p class="yrd-note">Choose how to connect this device the first time. After that, local campaign saves upload automatically. If another device has newer progress, automatic upload pauses to prevent overwriting it.</p>' +
          '<div id="yrdCloudSaveStatus" class="yrd-message" role="status" aria-live="polite">Checking cloud save…</div>' +
          '<div class="yrd-actions"><button type="button" class="primary" id="yrdUploadSave">UPLOAD THIS DEVICE</button><button type="button" id="yrdRestoreSave">RESTORE CLOUD SAVE</button></div></div>' +
        '<div class="yrd-card"><b>Online duels</b><p class="yrd-note">Account login is available. Live matchmaking and multiplayer duels are not enabled yet.</p></div>' +
        '<div class="yrd-actions"><button type="button" id="yrdRefreshProfile">REFRESH</button><button type="button" id="yrdSignOut">LOG OUT</button><button type="button" id="yrdBackMenu">BACK TO MENU</button></div>' +
      '</section>');

    document.getElementById('yrdProfileForm').addEventListener('submit', async function (event) {
      event.preventDefault();
      var name = document.getElementById('yrdNewDisplayName').value.trim();
      if (!name || name.length > 24) {
        message('Player name must be between 1 and 24 characters.', true);
        return;
      }
      var saveButton = document.getElementById('yrdSaveName');
      saveButton.disabled = true;
      try {
        var update = await client.from('player_profiles')
          .update({ display_name: name })
          .eq('user_id', user.id)
          .select('player_tag, display_name')
          .single();
        if (update.error) throw update.error;
        await showProfile('Player name updated.');
      } catch (error) {
        message(error && error.message ? error.message : 'Could not update player name.', true);
        saveButton.disabled = false;
      }
    });

    document.getElementById('yrdUploadSave').addEventListener('click', function () {
      uploadCloudSave(true).catch(function (error) {
        setCloudSaveStatus(error && error.message ? error.message : 'Cloud upload failed.', true);
      });
    });
    document.getElementById('yrdRestoreSave').addEventListener('click', function () {
      restoreCloudSave().catch(function (error) {
        setCloudSaveStatus(error && error.message ? error.message : 'Cloud restore failed.', true);
      });
    });
    refreshCloudSaveStatus(user.id);
    document.getElementById('yrdRefreshProfile').addEventListener('click', function () { showProfile('Profile refreshed.'); });
    document.getElementById('yrdSignOut').addEventListener('click', async function () {
      var button = document.getElementById('yrdSignOut');
      button.disabled = true;
      var result = await client.auth.signOut({ scope: 'local' });
      if (result.error) {
        message(result.error.message || 'Could not log out.', true);
        button.disabled = false;
        return;
      }
      currentSession = null;
      showAuth('login', 'You have logged out.');
    });
    document.getElementById('yrdBackMenu').addEventListener('click', function () {
      if (typeof window.showMainMenu === 'function') window.showMainMenu();
    });
  }

  function syncStateKey(userId) {
    return 'yrd_cloud_sync_' + userId;
  }

  function getSyncState(userId) {
    try {
      return JSON.parse(localStorage.getItem(syncStateKey(userId)) || '{}');
    } catch (error) {
      return {};
    }
  }

  function setSyncState(userId, state) {
    localStorage.setItem(syncStateKey(userId), JSON.stringify(state));
  }

  function setCloudSaveStatus(text, isError) {
    var node = document.getElementById('yrdCloudSaveStatus');
    if (!node) return;
    node.textContent = text;
    node.style.color = isError ? '#ff9b9b' : '#9ee7bd';
  }

  function readLocalCampaignSave() {
    var raw = localStorage.getItem('yrd_campaign_v32');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error('This device save could not be read. It has not been changed.');
    }
  }

  async function getCloudCampaignSave(userId) {
    var result = await client.from('game_saves')
      .select('save_data, updated_at, game_version')
      .eq('user_id', userId)
      .eq('slot_id', 'main')
      .maybeSingle();
    if (result.error) throw result.error;
    return result.data;
  }

  async function uploadCloudSave(manual) {
    if (!currentSession || !currentSession.user) throw new Error('Log in before syncing a save.');
    var userId = currentSession.user.id;
    var localSave = readLocalCampaignSave();
    if (!localSave) throw new Error('No local campaign save was found on this device.');
    var cloudSave = await getCloudCampaignSave(userId);
    var state = getSyncState(userId);
    if (!manual && !state.enabled) return;
    if (!manual && cloudSave && !state.lastSyncAt) {
      setCloudSaveStatus('A cloud save already exists. Choose restore or upload manually to decide which progress to keep.', true);
      return;
    }
    if (!manual && cloudSave && state.lastSyncAt &&
        Date.parse(cloudSave.updated_at) > Date.parse(state.lastSyncAt) + 1000) {
      setCloudSaveStatus('A newer cloud save was found, possibly from another device. Automatic upload is paused to protect that progress. Choose RESTORE CLOUD SAVE or manually confirm an upload.', true);
      return;
    }
    if (manual && cloudSave && !window.confirm('A cloud save already exists. Replace it with this device\'s current save?')) {
      setCloudSaveStatus('Upload cancelled. Neither save was changed.', false);
      return;
    }
    var saved = await client.from('game_saves').upsert({
      user_id: userId,
      slot_id: 'main',
      game_version: '12.53(3)',
      save_data: localSave
    }, { onConflict: 'user_id,slot_id' }).select('updated_at').single();
    if (saved.error) throw saved.error;
    setSyncState(userId, { enabled: true, lastSyncAt: saved.data.updated_at });
    setCloudSaveStatus('Cloud save uploaded. Automatic sync is enabled on this device.', false);
  }

  async function restoreCloudSave() {
    if (!currentSession || !currentSession.user) throw new Error('Log in before restoring a save.');
    var userId = currentSession.user.id;
    var cloudSave = await getCloudCampaignSave(userId);
    if (!cloudSave) {
      setCloudSaveStatus('No cloud save exists for this account yet. Upload this device to create one.', false);
      return;
    }
    var localRaw = localStorage.getItem('yrd_campaign_v32');
    if (localRaw && !window.confirm('Replace this device\'s current campaign with the cloud save? A backup of the current local save will be kept on this device.')) {
      setCloudSaveStatus('Restore cancelled. Neither save was changed.', false);
      return;
    }
    if (localRaw) {
      localStorage.setItem('yrd_campaign_backup_before_cloud_restore_' + Date.now(), localRaw);
    }
    localStorage.setItem('yrd_campaign_v32', JSON.stringify(cloudSave.save_data));
    setSyncState(userId, { enabled: true, lastSyncAt: cloudSave.updated_at });
    setCloudSaveStatus('Cloud save restored. Reloading the game to apply it…', false);
    window.setTimeout(function () { window.location.reload(); }, 700);
  }

  async function refreshCloudSaveStatus(userId) {
    installAutoSync();
    try {
      var cloudSave = await getCloudCampaignSave(userId);
      var state = getSyncState(userId);
      if (!cloudSave) {
        setCloudSaveStatus('No cloud save yet. Upload this device to create your first cloud backup.', false);
      } else if (!state.enabled || !state.lastSyncAt) {
        setCloudSaveStatus('Cloud save found. Choose RESTORE CLOUD SAVE or UPLOAD THIS DEVICE. Nothing will be overwritten automatically.', false);
      } else if (Date.parse(cloudSave.updated_at) > Date.parse(state.lastSyncAt) + 1000) {
        setCloudSaveStatus('Cloud save is newer than this device\'s last sync. Restore it or manually confirm an upload.', true);
      } else {
        setCloudSaveStatus('Cloud save linked. Automatic upload is enabled for local campaign saves.', false);
      }
    } catch (error) {
      setCloudSaveStatus(error && error.message ? error.message : 'Could not check cloud save status.', true);
    }
  }

  var autoSyncTimer = null;
  function scheduleAutoSync() {
    if (autoSyncTimer) window.clearTimeout(autoSyncTimer);
    autoSyncTimer = window.setTimeout(function () {
      uploadCloudSave(false).catch(function (error) {
        setCloudSaveStatus(error && error.message ? error.message : 'Automatic cloud sync failed.', true);
      });
    }, 1400);
  }

  function installAutoSync() {
    if (window.__yrdAutoSyncInstalled || typeof window.saveCampaign !== 'function') return;
    var originalSaveCampaign = window.saveCampaign;
    window.saveCampaign = function () {
      var result = originalSaveCampaign.apply(this, arguments);
      if (currentSession && currentSession.user) {
        var state = getSyncState(currentSession.user.id);
        if (state.enabled) scheduleAutoSync();
      }
      return result;
    };
    window.__yrdAutoSyncInstalled = true;
  }

  window.showPlayerAccount = async function () {
    if (!client) {
      showAuth('login', 'The account service is still loading. Please try again.');
      return;
    }
    var response = await client.auth.getSession();
    if (response.error) {
      showAuth('login', response.error.message || 'Could not check your session.');
      return;
    }
    currentSession = response.data.session;
    if (currentSession) await showProfile('');
    else showAuth('login', '');
  };

  window.showPlayerAccountOnFirstVisit = async function () {
    if (!client) {
      render(baseStyles() + '<section class="yrd-account"><h2>Player Account</h2><p>The account service could not load. Check your connection and reload the game.</p></section>');
      return;
    }
    try {
      var response = await client.auth.getSession();
      if (response.error) {
        showAuth('login', response.error.message || 'Could not check your account session.');
        return;
      }
      currentSession = response.data.session || null;
      if (currentSession) {
        installAutoSync();
        return; // Existing signed-in players go straight into the game.
      }
      var hasUsedAccount = false;
      try { hasUsedAccount = localStorage.getItem('yrd_account_seen_v1') === '1'; } catch (storageError) {}
      showAuth(hasUsedAccount ? 'login' : 'signup',
        hasUsedAccount ? 'Log in to continue your game.' : 'Create your player account to get started.');
    } catch (error) {
      showAuth('login', error && error.message ? error.message : 'Could not check your account session.');
    }
  };

  window.showOnlineRankedInfo = function () {
    window.showPlayerAccount();
  };


  function installSettingsAccountEntry() {
    if (window.__yrdSettingsAccountEntryInstalled ||
        typeof window.renderPlayerAccountPanel !== 'function') return;
    var originalRender = window.renderPlayerAccountPanel;
    window.renderPlayerAccountPanel = function (root) {
      var result = originalRender.apply(this, arguments);
      if (!root || !root.querySelector) return result;
      var section = root.querySelector('.options-section');
      if (!section || section.querySelector('#yrdOnlineAccountEntry')) return result;
      var status = Array.prototype.find.call(section.querySelectorAll('p'), function (node) {
        return node.textContent.indexOf('CLOUD STATUS: NOT CONNECTED') !== -1;
      });
      if (status) {
        status.innerHTML = '<b style="color:#9ee7bd">ONLINE ACCOUNT: AVAILABLE</b><br>' +
          'Sign in or create your account to connect this device and enable cloud campaign saves.';
      }
      var entry = document.createElement('div');
      entry.id = 'yrdOnlineAccountEntry';
      entry.style.cssText = 'margin-top:12px;padding:12px;border:1px solid #65b9df66;border-radius:10px;background:#06182b';
      entry.innerHTML = '<b style="color:#ffe39a">ONLINE PLAYER ACCOUNT</b>' +
        '<p style="color:#b9d4e6;font-size:12px;line-height:1.5">Use one account across your devices. Your local Player ID and save export/import remain available as backup tools.</p>' +
        '<button type="button" id="yrdOpenOnlineAccount" style="padding:10px 14px;border-radius:8px;border:1px solid #e5c77d;background:#b99145;color:#101522;font-weight:800">OPEN ONLINE ACCOUNT</button>';
      section.appendChild(entry);
      entry.querySelector('#yrdOpenOnlineAccount').addEventListener('click', function () {
        if (typeof window.showPlayerAccount === 'function') window.showPlayerAccount();
      });
      return result;
    };
    window.__yrdSettingsAccountEntryInstalled = true;
  }

  // Keep the account name available even when the game recreates its menu DOM.
  var menuPlayerName = 'DUELIST';

  function setMenuPlayerName(name) {
    menuPlayerName = String(name || 'DUELIST').trim().slice(0, 24) || 'DUELIST';
    var profile = document.querySelector('.nr-profile-live');
    if (!profile) return;

    // Preserve the original avatar reservation and expand the full profile panel.
    // The name wraps to two lines instead of being silently clipped with an ellipsis.
    profile.style.width = '64%';
    profile.style.marginLeft = '35%';
    profile.style.height = '15.5%';
    profile.style.padding = '0 1%';
    profile.style.boxSizing = 'border-box';
    profile.style.overflow = 'visible';
    profile.style.display = 'flex';
    profile.style.flexDirection = 'column';
    profile.style.alignItems = 'flex-start';
    profile.style.justifyContent = 'center';
    profile.style.gap = '1px';

    if (!document.getElementById('yrd-menu-profile-layout-v3')) {
      var layoutStyle = document.createElement('style');
      layoutStyle.id = 'yrd-menu-profile-layout-v3';
      layoutStyle.textContent =
        '.nr-profile-live:before{left:0!important;width:100%!important;top:2%!important;height:96%!important}' +
        '.nr-profile-live .nr-player-name-live{display:-webkit-box!important;width:100%!important;max-width:100%!important;min-width:0!important;font-size:.60em!important;line-height:1.05!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;overflow:hidden!important;text-overflow:clip!important}' +
        '.nr-profile-live .nr-level-live{position:relative!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;align-self:flex-start!important;width:100%!important;margin:0!important;font-size:.64em!important;line-height:1!important;white-space:nowrap!important}' +
        '.nr-profile-live .nr-exp-track{position:relative!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;align-self:flex-start!important;width:94%!important;max-width:100%!important;height:4px!important;margin:0!important}' +
        '.nr-profile-live small{position:relative!important;left:auto!important;right:auto!important;top:auto!important;transform:none!important;align-self:flex-start!important;width:100%!important;margin:0!important;font-size:.48em!important;line-height:1!important;white-space:nowrap!important}';
      (document.head || document.documentElement).appendChild(layoutStyle);
    }

    var level = profile.querySelector('.nr-level-live');
    var expTrack = profile.querySelector('.nr-exp-track');
    var expText = profile.querySelector('small');
    if (level) {
      level.style.fontSize = '.64em';
      level.style.lineHeight = '1';
      level.style.whiteSpace = 'nowrap';
    }
    if (expTrack) {
      expTrack.style.height = '4px';
      expTrack.style.flex = 'none';
      expTrack.style.width = '94%';
    }
    if (expText) {
      expText.style.fontSize = '.48em';
      expText.style.lineHeight = '1';
      expText.style.whiteSpace = 'nowrap';
    }

    var label = profile.querySelector('.nr-player-name-live');
    if (!label) {
      label = document.createElement('div');
      label.className = 'nr-player-name-live';
      label.style.cssText = 'position:relative;display:-webkit-box;width:100%;max-width:100%;min-width:0;overflow:hidden;font:900 .60em/1.05 Arial,sans-serif;color:#fff;text-shadow:0 2px 4px #000;z-index:4;pointer-events:none;flex:none;white-space:normal;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2';
      profile.insertBefore(label, profile.firstChild);
    }
    label.textContent = menuPlayerName;
    label.setAttribute('aria-label', 'Player name: ' + menuPlayerName);
    label.setAttribute('title', menuPlayerName);
  }

  async function refreshMenuPlayerName() {
    if (!currentSession || !currentSession.user || !client) {
      setMenuPlayerName('DUELIST');
      return;
    }
    var user = currentSession.user;
    var name = user.user_metadata && (user.user_metadata.display_name || user.user_metadata.full_name);
    try {
      var response = await client.from('player_profiles')
        .select('display_name')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!response.error && response.data && response.data.display_name) {
        name = response.data.display_name;
      } else if (response.error) {
        console.warn('Could not load the menu player name:', response.error.message);
      }
    } catch (error) {
      console.warn('Could not load the menu player name:', error);
    }
    setMenuPlayerName(name || 'DUELIST');
  }

  function installMenuPlayerName() {
    if (window.__yrdMenuPlayerNameInstalled) return;
    window.__yrdMenuPlayerNameInstalled = true;
    // The menu is rendered dynamically inside the game iframe. Observe that DOM
    // directly instead of depending on wrapping showMainMenu at script-load time.
    var observer = new MutationObserver(function () {
      var profile = document.querySelector('.nr-profile-live');
      if (profile && !profile.querySelector('.nr-player-name-live')) {
        setMenuPlayerName(menuPlayerName);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    Promise.resolve().then(refreshMenuPlayerName);
  }

  function init() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      window.showOnlineRankedInfo = function () {
        render(baseStyles() + '<section class="yrd-account"><h2>Player Account</h2><p>The account service could not load. Check your internet connection and reload the game.</p><button type="button" onclick="showMainMenu()">BACK TO MENU</button></section>');
      };
      return;
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    installMenuPlayerName();

    // Restore the saved session on startup so cloud sync works without reopening Account.
    client.auth.onAuthStateChange(function (event, session) {
      currentSession = session || null;
      if (currentSession) installAutoSync();
      Promise.resolve().then(refreshMenuPlayerName);
    });

    client.auth.getSession().then(function (response) {
      if (response.error) {
        console.warn('Could not restore the player session:', response.error.message);
        return;
      }
      currentSession = response.data.session || null;
      if (currentSession) installAutoSync();
      refreshMenuPlayerName();
    }).catch(function (error) {
      console.warn('Could not restore the player session:', error);
    });

    installAutoSync();
    installSettingsAccountEntry();
  }

  init();

  // Connect the existing Settings > Player Account tab to the real account screen.
  // The previous local Player ID/export/import foundation remains untouched.
  var originalShowOptionsSection = window.showOptionsSection;
  if (typeof originalShowOptionsSection === 'function') {
    window.showOptionsSection = function (section) {
      if (section === 'account') {
        window.showPlayerAccount().catch(function (error) {
          console.error('Could not open Player Account:', error);
          render(baseStyles() + '<section class="yrd-account"><h2>Player Account</h2><p>The account screen could not open. Please try again.</p><button type="button" onclick="showMainMenu()">BACK TO MENU</button></section>');
        });
        return;
      }
      return originalShowOptionsSection.apply(this, arguments);
    };
  }
})();