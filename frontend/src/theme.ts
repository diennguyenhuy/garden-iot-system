import { createTheme, type MantineColorsTuple } from '@mantine/core';

// Forest Green scale anchored around #245C45 (index 7) & Sage #8BAF91 (index 3)
const forestGreen: MantineColorsTuple = [
  '#edf5ef',
  '#d7e8dc',
  '#b4d3be',
  '#8baf91',
  '#689574',
  '#4c7f5e',
  '#376e4f',
  '#245c45',
  '#1c4c38',
  '#133a2a',
];

const softLime: MantineColorsTuple = [
  '#f6fae9',
  '#eaf3d4',
  '#d8e9b5',
  '#c5dda0',
  '#b1d07e',
  '#9bc25e',
  '#85ad48',
  '#6c8f36',
  '#56732a',
  '#3f561d',
];

export const gardenTheme = createTheme({
  primaryColor: 'forest',
  primaryShade: 7,
  colors: {
    forest: forestGreen,
    lime: softLime,
  },
  fontFamily:
    "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: {
    fontFamily:
      "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontWeight: '700',
  },
  defaultRadius: 'md',
  components: {
    Card: {
      defaultProps: {
        radius: 'lg',
        withBorder: true,
      },
    },
    Paper: {
      defaultProps: {
        radius: 'lg',
      },
    },
    Button: {
      defaultProps: {
        radius: 'md',
      },
    },
  },
});
