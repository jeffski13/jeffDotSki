/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />
import { fireEvent, render, screen } from '@testing-library/react';
import NavigationBar, { defaultText, es, getPageTitle } from './NavigationBar';
import ROUTES from '../consts/ROUTES';
import { getThemeManager, THEME, type DomThemeSetter, type ThemeManager, type ThemeOSMonitor, type ThemeStore } from './darkTheme';

interface ThemeStoreWithManipulations extends ThemeStore {
  themeInLocalStorageMock: string | null;
  osPreferredThemeMock: string | null;
}

const themeStoreWithManipulations: ThemeStoreWithManipulations = {
  themeInLocalStorageMock: null,
  osPreferredThemeMock: null,
  getLocalStorageTheme: function (): string | null {
    return this.themeInLocalStorageMock;
  },
  getOSPreferredTheme: function (): string | null {
    return this.osPreferredThemeMock;
  },
  setLocalStorageTheme: function (theme: string): void {
    this.themeInLocalStorageMock = theme;
  }
}

const domThemeSetterMock: DomThemeSetter = {
  setThemeInDom: function (theme: string): void {
  }
}

const themeOSMonitorMock: ThemeOSMonitor = {
  domThemeSetter: domThemeSetterMock,
  themeStore: themeStoreWithManipulations,
  setup: function (): void {
  }
}

describe('NavigationBar', () => {

  it('happy path render test', () => {
    render(<NavigationBar themeManager={getThemeManager(themeStoreWithManipulations, domThemeSetterMock, themeOSMonitorMock)} />);
    expect(screen.queryByText(/About Me/)).toBeInTheDocument();
    const moreButton = screen.getByText(/More/i);
    fireEvent.click(moreButton);
    //dark theme button present
    expect(screen.queryByText(/Dark Mode/)).toBeInTheDocument();
  });

  it('correct theme on startup if user previously saved theme', () => {
    const themeStore = { ...themeStoreWithManipulations };
    themeStore.themeInLocalStorageMock = 'dark';
    render(<NavigationBar themeManager={getThemeManager(themeStore, domThemeSetterMock, themeOSMonitorMock)} />);
    //dark theme button present
    const moreButton = screen.getByText(/More/i);
    fireEvent.click(moreButton);
    expect(screen.queryByText(/Light Mode/)).toBeInTheDocument();
  });

  it('correct theme on startup if user has OS preferred theme', () => {
    const themeStore = { ...themeStoreWithManipulations };
    themeStore.osPreferredThemeMock = 'dark';
    render(<NavigationBar themeManager={getThemeManager(themeStore, domThemeSetterMock, themeOSMonitorMock)} />);
    //dark theme button present
    const moreButton = screen.getByText(/More/i);
    fireEvent.click(moreButton);
    expect(screen.queryByText(/Light Mode/)).toBeInTheDocument();
  });
  
  it('mode switches with dark mode button click', () => {
    render(<NavigationBar themeManager={getThemeManager(themeStoreWithManipulations, domThemeSetterMock, themeOSMonitorMock)} />);
    const moreButton = screen.getByText(/More/i);
    fireEvent.click(moreButton);
    const darkModeButton = screen.getByText(/Dark Mode/i);
    fireEvent.click(darkModeButton);
    expect(screen.queryByText(/Light Mode/)).toBeInTheDocument();
  });

  it('shows the current page title in the navbar', () => {
    window.history.pushState({}, '', ROUTES.aboutMe.bio);
    render(<NavigationBar themeManager={getThemeManager(themeStoreWithManipulations, domThemeSetterMock, themeOSMonitorMock)} />);
    expect(screen.getByTestId('navbar-mobile-title')).toHaveTextContent(defaultText.aboutBio);
    window.history.pushState({}, '', '/');
  });

  it('shows no page title on the home page', () => {
    window.history.pushState({}, '', '/');
    render(<NavigationBar themeManager={getThemeManager(themeStoreWithManipulations, domThemeSetterMock, themeOSMonitorMock)} />);
    expect(screen.queryByTestId('navbar-mobile-title')).not.toBeInTheDocument();
  });
});

describe('getPageTitle', () => {
  it('returns the title for known routes', () => {
    expect(getPageTitle(ROUTES.techPortfolio, defaultText)).toBe(defaultText.softwareEngineeringPortfolioShort);
    expect(getPageTitle(ROUTES.japanese.massOrder, defaultText)).toBe(defaultText.massOrder);
    expect(getPageTitle(ROUTES.pokePeru.extendedUniverse.claremore.dex, defaultText)).toBe(defaultText.pokePeruPokedex);
  });

  it('shows the parentheses to furigana title with furigana', () => {
    const { container } = render(<>{getPageTitle(ROUTES.japanese.japaneseParenthesesToFurigana, defaultText)}</>);
    expect(container.querySelector('ruby')).toHaveTextContent('漢字かんじ');
    expect(container.querySelector('rt')).toHaveTextContent('かんじ');
    expect(container).toHaveTextContent('漢字（かんじ） →');
  });

  it('uses the given language', () => {
    expect(getPageTitle(ROUTES.aboutMe.drawing, es)).toBe(es.aboutDrawing);
  });

  it('ignores trailing slashes', () => {
    expect(getPageTitle(`${ROUTES.sitemap}/`, defaultText)).toBe(defaultText.allLinks);
  });

  it('returns null for the home page and unknown routes', () => {
    expect(getPageTitle('/', defaultText)).toBeNull();
    expect(getPageTitle('/not/a/page', defaultText)).toBeNull();
    expect(getPageTitle(ROUTES.japanese.qrRedirect, defaultText)).toBeNull();
  });

  it('has a title for every page route except home and redirect', () => {
    const collect = (obj: object): string[] => Object.values(obj).flatMap(v => typeof v === 'string' ? [v] : collect(v));
    const { external, ...internalRoutes } = ROUTES;
    collect(internalRoutes)
      .filter(route => route !== ROUTES.japanese.qrRedirect)
      .forEach(route => expect(getPageTitle(route, defaultText), route).not.toBeNull());
  });

  it('keeps every title short enough for a phone navbar', () => {
    const collect = (obj: object): string[] => Object.values(obj).flatMap(v => typeof v === 'string' ? [v] : collect(v));
    const { external, ...internalRoutes } = ROUTES;
    [defaultText, es].forEach(content => {
      collect(internalRoutes).forEach(route => {
        const { container, unmount } = render(<>{getPageTitle(route, content)}</>);
        const title = container.textContent ?? '';
        unmount();
        expect(title.length, `${route}: "${title}"`).toBeLessThanOrEqual(20);
      });
    });
  });
});
