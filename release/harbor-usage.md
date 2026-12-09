## Run with Harbor

Install Harbor and start Docker. The package was prepared with Harbor 0.27.0. From this release directory, run the reference solutions for all tasks or validate one scenario:

```bash
harbor run -p . -a oracle -n 4
harbor run -p ./breakout -a oracle
```

After publication, run by the Harbor dataset ID. Use a pinned content revision when reporting results.

```bash
harbor run -d @HARBOR_DATASET@ -a oracle -n 4
harbor run -d @HARBOR_DATASET@ -a codex -m "$MODEL" -k 5 -n 4
```

The dataset manifest pins the content digest of each member. The local directory layout lets Harbor publish all member tasks and the dataset in a single command. [Harbor Hub](https://hub.harborframework.com/)
