import { render, screen } from '@testing-library/react-native';

import { RichHtmlText } from '@/components/ui/RichHtmlText';
import { ThemeProvider } from '@/theme';

/**
 * This exact HTML string was captured live from the admin's WYSIWYG editor
 * (heading + center align, underline, an ordered list, bold + a custom color,
 * a custom font size, and a link) via its own toolbar buttons, then passed
 * through `sanitizeRichHtml` — not hand-written. It stands in for the
 * admin/app contract: if the admin ever starts emitting something this
 * component can't render, this is the test that should catch it.
 */
const ADMIN_SAVED_HTML =
  '<h2 style="text-align: center">Important Notice</h2>' +
  '<div>Please note the <span style="text-decoration-line: underline">venue change</span>.</div>' +
  '<ol><li>Step one</li><li>Step two</li><li>Step three</li></ol>' +
  '<p><span style="font-weight: bold; color: rgb(26, 122, 60)">30 minutes</span> ' +
  '<span style="font-size: 24px">early</span>. ' +
  '<a href="https://maps.google.com/?q=Rabbani+Markaz">Seating</a> is limited.</p>';

describe('RichHtmlText', () => {
  it('renders a heading, underline, an ordered list, bold+color, a custom size and a link', async () => {
    await render(
      <ThemeProvider>
        <RichHtmlText variant="callout" color="textSoft">
          {ADMIN_SAVED_HTML}
        </RichHtmlText>
      </ThemeProvider>,
    );

    expect(screen.getByText('Important Notice')).toBeOnTheScreen();
    expect(screen.getByText('Step one')).toBeOnTheScreen();
    expect(screen.getByText('1.')).toBeOnTheScreen();

    const bold = screen.getByText('30 minutes');
    expect(bold.props.style).toMatchObject({
      fontFamily: 'Figtree_700Bold',
      color: 'rgb(26, 122, 60)',
    });

    expect(screen.getByText('early').props.style).toMatchObject({ fontSize: 24 });
    expect(screen.getByText('venue change').props.style).toMatchObject({
      textDecorationLine: 'underline',
    });

    const link = screen.getByText('Seating');
    expect(link.props.accessibilityRole).toBe('link');
    expect(link.props.onPress).toBeInstanceOf(Function);
  });
});
