// Shown by check-interfaces when removable-media / mount-observe aren't
// connected. Runs with the gjs, GTK 4 and libadwaita from the gnome platform.
//
// usage: gjs -m interfaces-dialog.js <marker-file> <iface>...

import GLib from 'gi://GLib';
import Gdk from 'gi://Gdk?version=4.0';
import Gtk from 'gi://Gtk?version=4.0';
import Adw from 'gi://Adw?version=1';

const [markerPath, ...missing] = ARGV;
const snapName = GLib.getenv('SNAP_INSTANCE_NAME') || 'gthumb-unofficial';

// Labels as shown in GNOME Settings → Apps (Ubuntu)
const LABELS = {
    'removable-media': 'Read/write files on removable storage devices',
    'mount-observe': 'Read system mount information and disk quotas',
};

const commands = missing.map(i => `sudo snap connect ${snapName}:${i}`).join('\n');

function label(text, opts = {}) {
    return new Gtk.Label({
        label: text,
        wrap: true,
        xalign: 0,
        use_markup: opts.markup ?? false,
        css_classes: opts.css ?? [],
        selectable: opts.selectable ?? false,
    });
}

Adw.init();
const loop = new GLib.MainLoop(null, false);

const window = new Adw.Window({
    title: 'Thumbnails',
    icon_name: 'org.gnome.gthumb',
    default_width: 540,
    resizable: false,
});

const box = new Gtk.Box({
    orientation: Gtk.Orientation.VERTICAL,
    spacing: 12,
    margin_top: 12, margin_bottom: 18, margin_start: 18, margin_end: 18,
});

// App icon: load the SVG from the snap directly, fall back to the icon theme
const ICON_NAME = 'org.gnome.gthumb';
const iconFile = `${GLib.getenv('SNAP') ?? ''}/usr/share/icons/hicolor/scalable/apps/${ICON_NAME}.svg`;
const icon = GLib.file_test(iconFile, GLib.FileTest.EXISTS)
    ? Gtk.Image.new_from_file(iconFile)
    : Gtk.Image.new_from_icon_name(ICON_NAME);
icon.pixel_size = 64;
icon.css_classes = ['icon-dropshadow'];
icon.valign = Gtk.Align.CENTER;

const titleLabel = label('USB drives and SD cards are not accessible', {css: ['title-2']});
titleLabel.hexpand = true;
const header = new Gtk.Box({spacing: 14});
header.append(icon);
header.append(titleLabel);
box.append(header);
box.append(label('To browse and import photos from removable media, Thumbnails ' +
    'needs permissions that are not granted automatically.'));

box.append(label('In Settings', {css: ['heading']}));
box.append(label('Open <b>Settings → Apps → Thumbnails</b> and turn on:\n' +
    missing.map(i => `•  ${GLib.markup_escape_text(LABELS[i] ?? i, -1)}`).join('\n'),
    {markup: true}));

box.append(label('Or in a terminal', {css: ['heading']}));
const cmdFrame = new Gtk.Frame();
const cmdLabel = label(commands, {css: ['monospace'], selectable: true});
cmdLabel.margin_top = cmdLabel.margin_bottom = 8;
cmdLabel.margin_start = cmdLabel.margin_end = 10;
cmdFrame.set_child(cmdLabel);
box.append(cmdFrame);

const dontShow = new Gtk.CheckButton({label: 'Don’t show this again'});

const copyButton = new Gtk.Button({label: 'Copy Commands'});
copyButton.connect('clicked', () => {
    const bytes = new GLib.Bytes(new TextEncoder().encode(commands + '\n'));
    window.get_clipboard().set_content(
        Gdk.ContentProvider.new_for_bytes('text/plain;charset=utf-8', bytes));
    copyButton.label = 'Copied';
});

const closeButton = new Gtk.Button({label: 'Close', css_classes: ['suggested-action']});
closeButton.connect('clicked', () => window.close());

const buttons = new Gtk.Box({spacing: 8, margin_top: 6});
dontShow.hexpand = true;
buttons.append(dontShow);
buttons.append(copyButton);
buttons.append(closeButton);
box.append(buttons);

const view = new Adw.ToolbarView({content: box});
view.add_top_bar(new Adw.HeaderBar({show_title: false}));
window.set_content(view);

window.connect('close-request', () => {
    if (dontShow.active && markerPath) {
        try {
            GLib.file_set_contents(markerPath, '');
        } catch (e) {
            logError(e);
        }
    }
    loop.quit();
    return false;
});

window.present();
loop.run();
