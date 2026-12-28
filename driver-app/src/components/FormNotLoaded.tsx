import { ErrorText } from './ui';

/** In place of a form whose code could not be fetched. */
export function FormNotLoaded() {
  return (
    <ErrorText>
      This form did not load. Check your internet and open the page again.
    </ErrorText>
  );
}
