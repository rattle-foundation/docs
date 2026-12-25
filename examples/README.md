# Examples

Every program and every output on the hand-written pages comes from here. `steps.toml` says, for each project, which files to write and which commands to run; `output/` holds what a release printed.

## Run them all again

On Linux x86-64 with Python 3.11 or newer, with the path of a release package, unpacked or as its `.tar.xz`:

```sh
python3 examples/run.py /path/to/rattle-x86_64-linux.tar.xz          # record the outputs anew
python3 examples/run.py /path/to/rattle-x86_64-linux.tar.xz --check  # compare with the recorded ones
python3 examples/run.py PACKAGE --only spikes                        # one project
```

Each project runs in a fresh folder with its own home. The path of the package shows in the outputs as `/home/you/.rattle/versions/...`. `--check` ignores times, sizes and the clock; every other difference is a change in what the release says, so read it and then the pages that show it.

A full run takes a few minutes and proves many programs.

## At a new release

1. Change `tag` in `docs.toml`.
2. Run the examples with the new package.
3. Read the differences in `output/`, mend the text of the pages, and commit both.
