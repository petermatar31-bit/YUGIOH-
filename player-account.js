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
          if (result.data.session) {
            currentSession = result.data.session;
            await showProfile('Account created successfully.');
          } else {
            showAuth('login', 'Account created. Check your email for a confirmation link, then log in.');
          }
        } else {
          result = await client.auth.signInWithPassword({ email: email, password: password });
          if (result.error) throw result.error;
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
        '<div class="yrd-card"><b>Cloud saves</b><p class="yrd-note">Your account and player tag are ready. Cloud-save upload and restore will be connected in the next development step.</p></div>' +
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

    document.getElementById('yrdRefreshProfile').addEventListener('click', function () { showProfile('Profile refreshed.'); });
    document.getElementById('yrdSignOut').addEventListener('click', async function () {
      var button = document.getElementById('yrdSignOut');
      button.disabled = true;
      var result = await client.auth.signOut();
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

  window.showOnlineRankedInfo = function () {
    window.showPlayerAccount();
  };

  function init() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      window.showOnlineRankedInfo = function () {
        render(baseStyles() + '<section class="yrd-account"><h2>Player Account</h2><p>The account service could not load. Check your internet connection and reload the game.</p><button type="button" onclick="showMainMenu()">BACK TO MENU</button></section>');
      };
      return;
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }

  init();
})();