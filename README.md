# Pollen Plymouth

<p align="center">
  <img src="preview.gif" alt="The Pollen flower blooms and folds back into a seed on a black background.">
</p>

The flower blooms, a golden highlight travels around it, then the petals fold back into the seed. The six-second animation loops at 25 fps on pure black.

The `pollen/` directory contains the ready-to-use Plymouth script theme. You can build and install it without the Pollen desktop checkout.

## NixOS

Run `nix build path:.` to build the theme. To use it from a NixOS flake, add the checkout as an input and follow the system's nixpkgs.

```nix
inputs.pollen-plymouth = {
  url = "path:/path/to/pollen-plymouth";
  inputs.nixpkgs.follows = "nixpkgs";
};
```

Select the theme in a module that has access to `inputs` and `pkgs`.

```nix
boot.plymouth = {
  enable = true;
  theme = "pollen";
  themePackages = [
    inputs.pollen-plymouth.packages.${pkgs.stdenv.hostPlatform.system}.default
  ];
};
```

## Other Linux distributions

These steps assume Plymouth already shows a splash screen at boot. Pollen needs
the `script` plugin. On Fedora, install [`plymouth-plugin-script`](https://packages.fedoraproject.org/pkgs/plymouth/plymouth-plugin-script/)
with `sudo dnf install plymouth-plugin-script`.

From the root of this checkout, install the prebuilt theme. Keep the directory
name `pollen` because the theme uses absolute paths.

```sh
sudo install -Dm644 -t /usr/share/plymouth/themes/pollen pollen/*
```

Follow the steps for your distribution, then reboot once the rebuild succeeds.

### Arch Linux, Debian and Fedora

Run the first command to see your current theme. Keep its name in case you
want to switch back. The second command selects Pollen and rebuilds the initramfs.

```sh
sudo plymouth-set-default-theme
sudo plymouth-set-default-theme -R pollen
```

To switch back, repeat the second command with the previous theme name.
For first-time setup on Arch, see the [ArchWiki Plymouth guide](https://wiki.archlinux.org/title/Plymouth).

### Ubuntu

Note the current theme with `readlink -f /usr/share/plymouth/themes/default.plymouth`.
Register Pollen, select it from the menu, then rebuild the initramfs.

```sh
sudo update-alternatives --install /usr/share/plymouth/themes/default.plymouth \
  default.plymouth /usr/share/plymouth/themes/pollen/pollen.plymouth 100
sudo update-alternatives --config default.plymouth
sudo update-initramfs -u
```

To switch back, repeat the last two commands and choose the previous theme.

## Regenerating the animation

With Node.js 22 or later and `rsvg-convert` on your path, run `node generate.mjs`.
The generator reads the original SVG from `../pollen/brand/logo/pollen-logo.svg` and
writes the PNG frames, script and theme descriptor to `pollen/`.
For another checkout location, run `node generate.mjs ./pollen /path/to/pollen-logo.svg`.
Refresh the local input in your system flake with `nix flake update pollen-plymouth` after changing the theme.
