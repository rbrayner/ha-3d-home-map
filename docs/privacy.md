# Privacy

The map runs in your Home Assistant and in your browser. It sends nothing to us, to the author
of the original, or to another host. There is no usage report, no license check, no update
check, and no font from another host.

## What we removed

The original contacts its shop for a key, a trial, or a preview, and sends a report only if you
select that. It also asks a map server for the streets near your home, if you select that. The
code of all of this is not in this project. [The list of changes](CHANGES_FROM_UPSTREAM.md) has
the details.

A media player can give the address of a cover on another host. The map uses only the copy of
Home Assistant. Without a copy, there is no cover.

## What can still contact another host

Only an address that you add yourself:

- A picture from the internet as the background of the plan, or in a rule of the plan.
- A link that you put in the plan or on a button, when you open it.
- An add-on pack of the original, if you import one. It is code of its own.

The weather comes from Home Assistant. The service that you added there gets the location of your
home from Home Assistant, not from the map.

A link to the original project opens only when you select it.

## Check it yourself

1. Open the map, then the developer tools of your browser, then the network tab.
2. Load the page again.

Result: each request goes to your Home Assistant.

We check each change in two ways. `just network` looks for the address of another host in the
source and in the built files. `just test-browser` opens the built map in Chrome, and fails if
it asks another host. These checks are strong, but no test can prove that something never
happens.

## Who can see the past

Time travel uses the recorder of Home Assistant. The integration refuses the past of persons,
phones, and places. A user gets only the entities that this user may read.
