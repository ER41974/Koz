import React, { useEffect, useState } from "react";
import { Input } from "../../ui/Input";

type InputProps = React.ComponentProps<typeof Input>;

interface CommitInputProps extends Omit<InputProps, "value" | "onChange"> {
  value: string;
  onCommit: (value: string) => void;
}

/**
 * Text field that saves when the user is done (blur or Enter) instead of on
 * every keystroke. Return without committing to reject a value: the field then
 * goes back to the saved one.
 */
export const CommitInput: React.FC<CommitInputProps> = ({
  value,
  onCommit,
  ...props
}) => {
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  const commit = () => {
    const next = draft.trim();
    setDraft(value);
    if (next !== value) onCommit(next);
  };

  return (
    <Input
      variant="compact"
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
};
