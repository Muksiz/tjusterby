// Loaded before every test file (bunfig.toml): Math.random gives the same numbers in every run, so that a test on
// traffic, weather or anything else the game rolls dice for passes or fails the same way each time. A test that wants
// other numbers sets Math.random itself and puts it back after.
let seed = 20261
Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
