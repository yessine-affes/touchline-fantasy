const fs = require('node:fs');
const { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const derive = promisify(scrypt);
const { squadComplete, rosterError } = require('../src/app/domain/fantasy/squad-rules.ts');
const {
  scoringLineup,
  scorePerformance,
  validPerformances,
} = require('../src/app/domain/fantasy/scoring.ts');
const { rankTeams } = require('../src/app/domain/fantasy/standings.ts');

module.exports = function accounts(server, router, database) {
  const filename = database + '.accounts.json';
  const state = fs.existsSync(filename)
    ? JSON.parse(fs.readFileSync(filename, 'utf8'))
    : { users: [], leagues: [] };
  const save = () => {
    fs.writeFileSync(filename + '.tmp', JSON.stringify(state, null, 2), { mode: 0o600 });
    fs.renameSync(filename + '.tmp', filename);
  };
  const sessions = new Map();
  const attempts = new Map();
  const digest = (value) => createHash('sha256').update(value).digest('hex');
  const cookieName = 'touchline_session';
  const fail = (res, status, message) => res.status(status).json({ message });
  const userView = (user) => (user ? { id: user.id, email: user.email } : null);
  const teams = () => router.db.get('fantasyTeams').value();
  const ownTeam = (user) => teams().find((t) => t.ownerId === user.id && !t.isDemo);
  const rules = () => router.db.get('rules').value();
  const players = () => router.db.get('players').value();
  const safeTeam = (team) => {
    const { ownerId, ...rest } = team;
    return rest;
  };
  const validShape = (team) =>
    typeof team.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(team.id) &&
    typeof team.name === 'string' &&
    team.name.trim().length >= 3 &&
    team.name.length <= 30 &&
    typeof team.managerName === 'string' &&
    team.managerName.trim().length >= 2 &&
    team.managerName.length <= 30 &&
    router.db
      .get('clubs')
      .value()
      .some((c) => c.id === team.favoriteClubId) &&
    Array.isArray(team.playerIds) &&
    team.playerIds.length <= 11 &&
    team.playerIds.every((id) => typeof id === 'string' && id.length <= 100) &&
    (team.benchIds === undefined ||
      (Array.isArray(team.benchIds) &&
        team.benchIds.length <= 4 &&
        team.benchIds.every((id) => typeof id === 'string' && id.length <= 100))) &&
    (team.captainId === null || typeof team.captainId === 'string') &&
    typeof team.seasonStarted === 'boolean' &&
    Number.isInteger(team.lastRevealedGameweek) &&
    team.lastRevealedGameweek >= 0 &&
    team.lastRevealedGameweek <= rules().gameweekCount;
  const teamReady = (team) =>
    team &&
    squadComplete(team.playerIds, players(), rules()) &&
    !rosterError(team.playerIds, team.benchIds ?? [], players(), rules()) &&
    team.playerIds.includes(team.captainId);
  const issueSession = (res, user) => {
    const token = randomBytes(32).toString('hex');
    sessions.set(digest(token), { userId: user.id, expires: Date.now() + 12 * 3600000 });
    res.cookie(cookieName, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 12 * 3600000,
    });
  };
  server.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    const allowed = new Set(
      ['http://127.0.0.1:4300', 'http://localhost:4300', process.env.APP_ORIGIN].filter(Boolean),
    );
    if ((origin && !allowed.has(origin)) || req.headers['sec-fetch-site'] === 'cross-site')
      return fail(res, 403, 'This origin is not allowed.');
    if (['POST', 'PATCH', 'PUT'].includes(req.method) && !req.is('application/json'))
      return fail(res, 415, 'Use JSON requests.');
    const token = (req.headers.cookie ?? '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1);
    req.sessionKey = token ? digest(token) : '';
    const session = sessions.get(req.sessionKey);
    if (session && session.expires <= Date.now()) sessions.delete(req.sessionKey);
    req.account =
      session && session.expires > Date.now()
        ? state.users.find((u) => u.id === session.userId)
        : null;
    next();
  });
  server.get('/auth/session', (req, res) => res.json({ user: userView(req.account) }));
  server.post('/auth/logout', (req, res) => {
    sessions.delete(req.sessionKey);
    res.clearCookie(cookieName, { path: '/', sameSite: 'strict', httpOnly: true });
    res.json({ user: null });
  });
  for (const action of ['register', 'login'])
    server.post('/auth/' + action, async (req, res) => {
      try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = req.body.password;
        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          email.length > 254 ||
          typeof password !== 'string' ||
          password.length < 8 ||
          password.length > 128
        )
          return fail(res, 400, 'Enter a valid email and a password of 8–128 characters.');
        const key = req.ip + ':' + (action === 'register' ? action : email);
        const limit = action === 'register' ? 100 : 20;
        const recent = attempts.get(key) ?? { count: 0, until: Date.now() + 900000 };
        if (recent.until < Date.now()) {
          recent.count = 0;
          recent.until = Date.now() + 900000;
        }
        recent.count++;
        attempts.set(key, recent);
        if (recent.count > limit)
          return fail(res, 429, 'Too many attempts. Please try again in 15 minutes.');
        let user = state.users.find((u) => u.email === email);
        if (action === 'register') {
          if (user) return fail(res, 409, 'An account already uses this email. Sign in instead.');
          const salt = randomBytes(16).toString('hex');
          const hash = (
            await derive(password, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 })
          ).toString('hex');
          if (state.users.some((u) => u.email === email))
            return fail(res, 409, 'An account already uses this email.');
          user = { id: randomUUID(), email, salt, hash };
          state.users.push(user);
          save();
        } else {
          const hash = await derive(
            password,
            user?.salt ?? '00000000000000000000000000000000',
            64,
            { N: 32768, maxmem: 64 * 1024 * 1024 },
          );
          if (!user || !timingSafeEqual(hash, Buffer.from(user.hash, 'hex')))
            return fail(res, 401, 'Email or password is incorrect.');
        }
        sessions.delete(req.sessionKey);
        issueSession(res, user);
        res.status(action === 'register' ? 201 : 200).json({ user: userView(user) });
      } catch {
        fail(res, 500, 'Account request failed. Please try again.');
      }
    });
  server.get('/account/team', (req, res) =>
    req.account
      ? res.json(ownTeam(req.account) ? safeTeam(ownTeam(req.account)) : null)
      : fail(res, 401, 'Sign in first.'),
  );
  const leagueView = (league, user) => ({
    id: league.id,
    name: league.name,
    code: league.code,
    isOwner: league.ownerId === user.id,
    memberCount: league.memberIds.length,
    gameweek: league.gameweek,
  });
  server.use('/leagues', (req, res, next) =>
    req.account ? next() : fail(res, 401, 'Sign in to manage leagues.'),
  );
  server.get('/leagues', (req, res) =>
    res.json(
      state.leagues
        .filter((l) => l.memberIds.includes(req.account.id))
        .map((l) => leagueView(l, req.account)),
    ),
  );
  server.post('/leagues', (req, res) => {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const team = ownTeam(req.account);
    if (name.length < 3 || name.length > 40)
      return fail(res, 400, 'League name must contain 3–40 characters.');
    if (!team || team.seasonStarted)
      return fail(res, 409, 'Create your team and join leagues before starting your season.');
    if (state.leagues.filter((l) => l.ownerId === req.account.id).length >= 10)
      return fail(res, 400, 'You can create up to ten leagues.');
    const league = {
      id: randomUUID(),
      name,
      code: randomBytes(6).toString('hex').toUpperCase(),
      ownerId: req.account.id,
      memberIds: [req.account.id],
      gameweek: 0,
    };
    state.leagues.push(league);
    save();
    res.status(201).json(leagueView(league, req.account));
  });
  server.post('/leagues/join', (req, res) => {
    const league = state.leagues.find(
      (l) =>
        l.code ===
        String(req.body.code ?? '')
          .trim()
          .toUpperCase(),
    );
    if (!league) return fail(res, 404, 'Invite code not found. Check it and try again.');
    if (league.memberIds.includes(req.account.id)) return res.json(leagueView(league, req.account));
    const team = ownTeam(req.account);
    if (league.gameweek || !team || team.seasonStarted)
      return fail(
        res,
        409,
        'Join before the league and your own season have started. Create a team first.',
      );
    if (league.memberIds.length >= 50) return fail(res, 400, 'This league has reached 50 members.');
    league.memberIds.push(req.account.id);
    save();
    res.json(leagueView(league, req.account));
  });
  server.get('/leagues/:id', (req, res) => {
    const league = state.leagues.find(
      (l) => l.id === req.params.id && l.memberIds.includes(req.account.id),
    );
    if (!league) return fail(res, 404, 'League not found.');
    const facts = router.db.get('performances').value();
    const weeks = router.db
      .get('gameweeks')
      .value()
      .filter((w) => w.number <= league.gameweek);
    const members = league.memberIds.map((id) => ({
      id,
      team: teams().find((t) => t.ownerId === id && !t.isDemo),
    }));
    if (
      league.gameweek &&
      members.some(
        ({ team }) =>
          !teamReady(team) ||
          weeks.some(
            (w) => !validPerformances(facts, [...team.playerIds, ...(team.benchIds ?? [])], w.id),
          ),
      )
    )
      return fail(res, 409, 'League facts are incomplete. Please retry once the data is restored.');
    const rows = rankTeams(
      members.map(({ id, team }) => {
        const scores = team
          ? weeks.map((w) =>
              scoringLineup(team, players(), facts, w.id).reduce(
                (sum, pid) =>
                  sum +
                  scorePerformance(
                    players().find((p) => p.id === pid).position,
                    facts.find((p) => p.playerId === pid && p.gameweekId === w.id),
                  ).total *
                    (pid === team.captainId ? 2 : 1),
                0,
              ),
            )
          : [];
        return {
          id,
          name: team?.name ?? 'Team not created',
          managerName: team?.managerName ?? 'Manager',
          total: scores.reduce((a, b) => a + b, 0),
          latest: scores.at(-1) ?? 0,
          isYou: id === req.account.id,
          ready: !!teamReady(team),
        };
      }),
    );
    res.json({ ...leagueView(league, req.account), rows });
  });
  server.post('/leagues/:id/advance', (req, res) => {
    const league = state.leagues.find(
      (l) => l.id === req.params.id && l.ownerId === req.account.id,
    );
    if (!league) return fail(res, 404, 'Only the league creator can reveal results.');
    const target = req.body.gameweek;
    if (
      !Number.isInteger(target) ||
      target < 1 ||
      target > rules().gameweekCount ||
      target > league.gameweek + 1
    )
      return fail(res, 400, 'Reveal one gameweek at a time.');
    if (target <= league.gameweek) return res.json(leagueView(league, req.account));
    const members = league.memberIds.map((id) =>
      teams().find((t) => t.ownerId === id && !t.isDemo),
    );
    if (members.some((t) => !teamReady(t)))
      return fail(
        res,
        409,
        'Every member needs a valid saved starting XI and captain before revealing results.',
      );
    const week = router.db
      .get('gameweeks')
      .value()
      .find((w) => w.number === target);
    const facts = router.db.get('performances').value();
    if (
      !week ||
      members.some(
        (t) => !validPerformances(facts, [...t.playerIds, ...(t.benchIds ?? [])], week.id),
      )
    )
      return fail(res, 409, 'Performance facts are incomplete. No gameweek was revealed.');
    for (const team of members)
      router.db
        .get('fantasyTeams')
        .find({ id: team.id })
        .assign({
          seasonStarted: true,
          lastRevealedGameweek: Math.max(team.lastRevealedGameweek, target),
        })
        .write();
    league.gameweek = target;
    save();
    res.json(leagueView(league, req.account));
  });
  // Explicit allowlist: never expose the raw JSON database, accounts or arbitrary writes.
  server.use((req, res, next) => {
    if (
      ['/clubs', '/players', '/rules', '/gameweeks', '/performances'].includes(req.path) &&
      ['GET', 'HEAD'].includes(req.method)
    )
      return next();
    const match = req.path.match(/^\/fantasyTeams(?:\/([^/]+))?$/);
    if (!match) return fail(res, 404, 'Resource not found.');
    const id = match[1];
    if (req.method === 'GET') {
      if (id) {
        const team = teams().find((t) => t.id === id);
        if (!team || (!team.isDemo && (!req.account || team.ownerId !== req.account.id)))
          return fail(res, 404, 'Team not found.');
        return res.json(safeTeam(team));
      }
      return res.json(
        teams()
          .filter((t) =>
            req.query.isDemo === 'true'
              ? t.isDemo
              : t.isDemo || (t.ownerId === req.account?.id && !!req.account),
          )
          .filter((t) => !req.query.id || t.id === req.query.id)
          .map(safeTeam),
      );
    }
    if (!req.account) return fail(res, 401, 'Sign in to save your team.');
    if (req.method === 'POST' && !id) {
      const own = ownTeam(req.account);
      if (own) return fail(res, 409, 'This account already has a team.');
      if (teams().some((t) => t.id === req.body.id))
        return fail(res, 409, 'Team ID already exists.');
      const {
        id,
        name,
        managerName,
        favoriteClubId,
        playerIds,
        benchIds,
        formation,
        captainId,
        seasonStarted,
        lastRevealedGameweek,
      } = req.body;
      req.body = {
        id,
        name,
        managerName,
        favoriteClubId,
        playerIds,
        benchIds,
        formation,
        captainId,
        seasonStarted,
        lastRevealedGameweek,
        ownerId: req.account.id,
        isDemo: false,
      };
      if (!validShape(req.body)) return fail(res, 400, 'Invalid team details.');
      return next();
    }
    const team = teams().find((t) => t.id === id && t.ownerId === req.account.id && !t.isDemo);
    if (!team) return fail(res, 404, 'Team not found.');
    if (req.method === 'DELETE') {
      if (state.leagues.some((l) => l.memberIds.includes(req.account.id)))
        return fail(res, 409, 'Teams belonging to a league cannot be deleted.');
      return next();
    }
    if (req.method !== 'PATCH') return fail(res, 405, 'Use PATCH to update your team.');
    const allowed = [
      'name',
      'managerName',
      'favoriteClubId',
      'playerIds',
      'benchIds',
      'formation',
      'captainId',
      'seasonStarted',
      'lastRevealedGameweek',
    ];
    if (Object.keys(req.body).some((k) => !allowed.includes(k)))
      return fail(res, 400, 'Unsupported team fields.');
    if (
      team.seasonStarted &&
      ['playerIds', 'benchIds', 'formation', 'captainId'].some((k) => k in req.body)
    )
      return fail(res, 409, 'Your season has started. Squad changes are locked.');
    if (team.seasonStarted && req.body.seasonStarted === false)
      return fail(res, 409, 'A started season cannot be reset.');
    if (
      'lastRevealedGameweek' in req.body &&
      (!Number.isInteger(req.body.lastRevealedGameweek) ||
        req.body.lastRevealedGameweek < team.lastRevealedGameweek ||
        req.body.lastRevealedGameweek >
          Math.min(rules().gameweekCount, team.lastRevealedGameweek + 1))
    )
      return fail(res, 400, 'Invalid season progress.');
    if (!validShape({ ...team, ...req.body })) return fail(res, 400, 'Invalid team details.');
    next();
  });
};
