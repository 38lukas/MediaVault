import { Box } from '@mui/material';

// Shown in the dropdown of a title search instead of results, so the form around it stays where it is.
export function SearchFailed({ text }: { text: string }) {
  return (
    <Box component="span" role="alert" sx={{ color: 'error.main' }}>
      {text}
    </Box>
  );
}
