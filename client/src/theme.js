import { createTheme } from "@mui/material/styles";

export const getTheme = (direction) =>
  createTheme({
    direction,

    palette: {
      mode: "light", // force consistent light mode
      background: {
        default: "#f4f6f8",
        paper: "#ffffff",
      },
      text: {
        primary: "#000000",
        secondary: "#555555",
      },
    },

    typography: {
      fontFamily: direction === "rtl" ? "Tahoma, Arial" : "Roboto, Arial",
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: "#f4f6f8",
            color: "#000",
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none", // prevents dark overlays
          },
        },
      },

      MuiMenuItem: {
        styleOverrides: {
          root: {
            color: "#000",
          },
        },
      },

      MuiSelect: {
        styleOverrides: {
          select: {
            color: "#000",
          },
        },
      },

      MuiInputBase: {
        styleOverrides: {
          input: {
            color: "#000",
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: "#ffffff",
            color: "#000000",
          },
        },
      },

      MuiPopover: {
        styleOverrides: {
          paper: {
            backgroundColor: "#ffffff",
            color: "#000000",
          },
        },
      },
    },
  });

// import { createTheme } from "@mui/material/styles";

// export const getTheme = (direction) =>
//   createTheme({
//     direction,
//     typography: {
//       fontFamily: direction === "rtl"
//         ? "Tahoma, Arial"
//         : "Roboto, Arial",
//     },
//   });
