// Every release, newest first. The first entry is the version shown in the lobby.
// When releasing, add an entry here and set the same version in package.json (a test checks they match).
export const CHANGELOG = [
  {
    version: '2.2.0', date: '2026-12-27', title: 'The regulars',
    changes: [
      'Opponents now think about what you could be holding, plan bluffs over several streets, and make human mistakes.',
      'Every opponent is a regular with their own style, temper, playing hours and way of typing. They remember you.',
      'Pick a live table: see who is sitting there, how wild it plays and the average pot.',
      'Players: see who you know, who is online, how you do against them, and join their table.',
      'Table chat you can type in. People answer, joke, complain and hold grudges.',
      'Players arrive, leave, step away and rebuy, and close decisions take them longer.'
    ]
  },
  {
    version: '2.1.0', date: '2026-12-27', title: 'Version log',
    changes: [
      'The main menu shows which version you are playing. Tap it to see what changed.'
    ]
  },
  {
    version: '2.0.0', date: '2026-12-27', title: 'The remake',
    changes: [
      'Rebuilt from scratch for phones, with a new lobby, table and bet slider.',
      'Accounts with a nickname and password.',
      'Play offline. Your progress syncs when you reconnect.',
      'Leave for the lobby, or close the app, and your seat and hand are kept.',
      'Fixed: uncalled bets no longer count as winnings.',
      'Fixed: a short all-in no longer lets everyone raise again.',
      'Fixed: the setting for mucking losing hands now works.',
      'Removed the made-up player counts, matchmaking and disconnects.'
    ]
  },
  {
    version: '1.0.0', title: 'The original',
    changes: ['Cash games and tournaments against bots, six themes, stats and player notes.']
  }
];

export const VERSION = CHANGELOG[0].version;
