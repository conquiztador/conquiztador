import { useState } from "react";

import { useMessages } from "app/i18n";

/** The second password field, and whether it matches the first. */
export function useRepeatedPassword(password: string) {
    const m = useMessages();
    const [repeated, setRepeated] = useState("");
    const [mismatch, setMismatch] = useState(false);
    return {
        check: () => {
            setMismatch(repeated !== password);
            return repeated === password;
        },
        clear: () => setRepeated(""),
        field: (
            <>
                <label>
                    {m.account.repeatPassword}
                    <input
                        type="password"
                        autoComplete="new-password"
                        required
                        value={repeated}
                        onChange={(e) => {
                            setRepeated(e.target.value);
                            setMismatch(false);
                        }}
                    />
                </label>
                {mismatch && <p role="alert">{m.account.passwordMismatch}</p>}
            </>
        ),
    };
}
