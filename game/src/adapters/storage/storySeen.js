//  Remembers which story scenes opened by themselves (spec story-scenes), per account and per browser, in localStorage under
//  infinity-grove.story-seen.<username>: a new account on a browser where someone else played starts with nothing seen. When storage
//  cannot be read or written the list lives in memory, so a scene plays at most once per page load.
import { sessionStore } from './sessionStore';

const KEY_PREFIX = 'infinity-grove.story-seen';

//  The key of an account; the list of a page with no logged account (`owner` null) lives in memory only
export const storySeenKey = (owner) => `${KEY_PREFIX}.${owner}`;

const loggedUsername = () => sessionStore.load()?.user?.username ?? null;

//  `storage` returns the Storage to use; it is read on every call because merely touching localStorage can throw.
//  `owner` returns the username whose list is read and written, read on every call because the account can change without a reload.
export const createStorySeen = (storage = () => globalThis.localStorage, owner = loggedUsername) =>
{
    const memory = new Map();   //  owner -> the list when storage cannot be read or written (spec D22)

    const memoryOf = (who) => memory.get(who) ?? [];

    //  A missing key or a storage that throws reads as the memory list; a value that is not a JSON array reads as []
    const read = (who) =>
    {
        if (who === null)
        {
            return memoryOf(who);
        }

        let value;

        try
        {
            value = storage().getItem(storySeenKey(who));
        }
        catch
        {
            return memoryOf(who);
        }

        if (value === null)
        {
            return memoryOf(who);
        }

        try
        {
            const list = JSON.parse(value);

            return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
        }
        catch
        {
            return [];
        }
    };

    return {
        seen: () => [ ...read(owner()) ],

        markSeen: (id) =>
        {
            const who = owner();
            const list = read(who);
            const next = list.includes(id) ? [ ...list ] : [ ...list, id ];

            memory.set(who, next);

            if (who === null)
            {
                return;
            }

            try
            {
                storage().setItem(storySeenKey(who), JSON.stringify(next));
            }
            catch
            {
                //  Storage unavailable: the list lasts until the page closes.
            }
        }
    };
};

export const storySeen = createStorySeen();
