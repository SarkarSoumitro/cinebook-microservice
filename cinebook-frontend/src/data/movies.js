export const MOVIES = [
  { id: 'midnight-harbor', title: 'Midnight Harbor', genre: 'Thriller', runtime: '2h 08m', rating: '8.4', cert: 'PG-13', status: 'Now showing' },
  { id: 'the-last-orchard', title: 'The Last Orchard', genre: 'Drama', runtime: '1h 52m', rating: '8.1', cert: 'PG', status: 'Now showing' },
  { id: 'neon-drift', title: 'Neon Drift', genre: 'Sci-Fi', runtime: '2h 21m', rating: '7.9', cert: 'PG-13', status: 'Now showing' },
  { id: 'paper-moons', title: 'Paper Moons', genre: 'Comedy', runtime: '1h 38m', rating: '7.6', cert: 'PG', status: 'Now showing' },
  { id: 'echoes-of-aster', title: 'Echoes of Aster', genre: 'Sci-Fi', runtime: '2h 04m', rating: '8.0', cert: 'PG-13', status: 'Coming soon', opens: 'Opens Dec 18' },
  { id: 'salt-and-ember', title: 'Salt & Ember', genre: 'Action', runtime: '1h 59m', rating: '7.7', cert: 'R', status: 'Coming soon', opens: 'Opens Dec 24' },
  { id: 'quiet-frequency', title: 'Quiet Frequency', genre: 'Mystery', runtime: '1h 47m', rating: '8.2', cert: 'PG-13', status: 'Coming soon', opens: 'Opens Jan 8' },
  { id: 'hollow-summit', title: 'Hollow Summit', genre: 'Adventure', runtime: '2h 15m', rating: '7.8', cert: 'PG-13', status: 'Archived', opens: 'Opens Jan 15' },
];
export const movieById = (id) => MOVIES.find((m) => m.id === id) || MOVIES[0];
