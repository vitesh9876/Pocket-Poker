<div align="center">
  <img src="dist/poker-192.png" width="88" alt="Gold spade on emerald felt">
  <h1>♠ Pocket Poker</h1>
  <p><strong>A digital chip tray for your live Texas Hold’em table.</strong></p>
  <p>Track wallets, run the betting, and settle the night on one phone.</p>
</div>

## At the table

<p align="center"><img src="docs/table.png" width="310" alt="Pocket Poker on a phone showing the table setup"></p>

<p align="center"><img src="docs/felt.png" width="850" alt="Close-up of Pocket Poker’s emerald felt and gold pot display"></p>

## Play a session

1. Add your players and starting chip balances, then set the blinds and optional ante.
2. Start a hand and record each check, call, bet, raise, fold, or all-in. Use the preset buttons or enter a custom wager.
3. Award the pot by selecting the winner or tied winners. Entering the physical cards is optional and lets the app calculate the best hands.
4. Rebuy between hands or finish the game to see the results. Players rank by **net profit**, with extra buy-ins shown separately.

## Rules and scope

| Setting | Behavior |
| --- | --- |
| Standard betting | Turn off **Everyone checks to advance** to close a round when eligible players have acted and settled outstanding bets. Full raises can reopen action. |
| House betting | **Everyone checks to advance** lets players continue raising until the table checks through. |
| Combined pot | Keeps contributions together under the group’s house rule. |
| Side pots | Select the side-pot option for contribution-based eligibility when players go all in for different amounts. |

Use **Use standard betting and side pots** in table setup to select both standard options together.

The app tracks live play with a physical deck. The host handles physical dealing and table rulings, including misdeals, exposed cards, and disputes. Pocket Poker does not run a tournament or process payments. See the [Poker TDA rules](https://www.pokertda.com/view-poker-tda-rules/) for tournament procedures and betting references.

## Run or deploy

```sh
python3 -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). For deployment, serve `dist/` as the root of an HTTPS static site. No backend or build step is required. On supported browsers, the app can be installed from the browser menu.

Browsers save sessions locally. Export a backup from **Players → Backups and display** before changing browsers, devices, or hosting addresses, then restore it on the new address. Players opening the same link each get their own local table.

## License

Source code is available under [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for copyright attribution. The Pocket Poker name, icon, and artwork are reserved.
