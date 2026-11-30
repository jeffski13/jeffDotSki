import { Navbar, NavDropdown, Nav, Button } from 'react-bootstrap';
import ROUTES from '../consts/ROUTES';
import './styles.css';
import { getContentByLanguage, getBrowserLanguage, type MultiLangContent } from './langSupport/langSupport';
import { THEME, type ThemeManager } from './darkTheme';
import { useEffect, useState } from 'react';

interface NavigationBarProps {
    themeManager: ThemeManager;
}

export interface ContentPerLanguage {
    teaching: string;
    teachingShort: string;
    teachingPortfolio: string;
    teachingResume: string;
    teachingPokePeru: string;
    pokePeruPokedex: string;
    pokePeruGymLeaders: string;
    pokePeruInfo: string;
    teachingPortfolioShort: string;
    softwareEngineeringPortfolioShort: string;
    japaneseCurrentSongShort: string;
    japaneseParenthesesToFuriganaShort: string;
    furiganaGeneratorShort: string;
    aboutTvShowsShort: string;
    softwareEngineering: string;
    softwareEngineeringShort: string;
    softwareEngineeringPortfolio: string;
    softwareEngineerResume: string;
    japanese: string;
    japaneseShort: string;
    japaneseCurrentSong: string;
    japaneseBible: string;
    japaneseMusicCovers: string;
    japaneseParenthesesToFurigana: string;
    furiganaGenerator: string;
    massOrder: string;
    qrLink: string;
    wordsToLearn: string;
    aboutMe: string;
    aboutMeShort: string;
    aboutBio: string;
    aboutTvShows: string;
    aboutDrawing: string;
    aboutTravel: string;
    more: string;
    allLinks: string;
    themeDark: string;
    themeLight: string;
}

export const es: ContentPerLanguage = {
    teaching: 'Profesor de Inglés',
    teachingShort: 'Profesor',
    teachingPortfolio: 'Portafolio de Profesor de Inglés',
    teachingResume: 'Currículum de Profesor de Inglés',
    teachingPokePeru: 'Pokemon En Perú',
    pokePeruPokedex: 'Pokédex',
    pokePeruGymLeaders: 'Líderes de Gimnasio',
    pokePeruInfo: 'Info de PokéPerú',
    teachingPortfolioShort: 'Portafolio Docente',
    softwareEngineeringPortfolioShort: 'Portafolio Software',
    japaneseCurrentSongShort: 'Letras',
    japaneseParenthesesToFuriganaShort: '() → Furigana',
    furiganaGeneratorShort: 'Furigana',
    aboutTvShowsShort: 'Series de TV',
    softwareEngineering: 'Ingeniería de Software',
    softwareEngineeringShort: 'Software',
    softwareEngineeringPortfolio: 'Portafolio de Ingeniería de Software',
    softwareEngineerResume: 'Currículum de Ingeniero de Software',
    japanese: 'Estudios de Japonés',
    japaneseShort: 'Japonés',
    japaneseCurrentSong: 'Letras para Estudiar',
    japaneseBible: 'Biblia en Japonés',
    japaneseMusicCovers: 'Música Japonesa',
    japaneseParenthesesToFurigana: 'Transformación de Parenthese a Furigana',
    furiganaGenerator: 'Generador de Furigana',
    massOrder: 'Orden de la Misa',
    qrLink: 'Código QR de Letras',
    wordsToLearn: 'Palabras para Aprender',
    aboutMe: 'Sobre Mí',
    aboutMeShort: 'Sobre',
    aboutBio: 'Biografía',
    aboutTvShows: 'Programas de Televisión',
    aboutDrawing: 'Dibujos',
    aboutTravel: 'Viajes',
    more: 'Más',
    allLinks: 'Todos los enlaces',
    themeDark: 'Modo Oscuro',
    themeLight: 'Modo Claro',
};
export const defaultText: ContentPerLanguage = {
    teaching: 'English Teacher',
    teachingShort: 'Teaching',
    teachingPortfolio: 'English Teacher Portfolio',
    teachingResume: 'English Teacher Resume',
    teachingPokePeru: 'Pokémon In Peru',
    pokePeruPokedex: 'Pokédex',
    pokePeruGymLeaders: 'Gym Leaders',
    pokePeruInfo: 'PokéPeru Info',
    teachingPortfolioShort: 'Teaching Portfolio',
    softwareEngineeringPortfolioShort: 'Software Portfolio',
    japaneseCurrentSongShort: 'Study Lyrics',
    japaneseParenthesesToFuriganaShort: '() → Furigana',
    furiganaGeneratorShort: 'Furigana',
    aboutTvShowsShort: 'TV Shows',
    softwareEngineering: 'Software Engineering',
    softwareEngineeringShort: 'Software',
    softwareEngineeringPortfolio: 'Software Engineering Portfolio',
    softwareEngineerResume: 'Software Engineer Resume',
    japanese: 'Japanese Studies',
    japaneseShort: 'Japanese',
    furiganaGenerator: 'Furigana Generator',
    massOrder: 'Order of Mass',
    japaneseCurrentSong: 'Lyrics For Studying',
    japaneseBible: 'Bible In Japanese',
    japaneseMusicCovers: 'My Piano Covers',
    japaneseParenthesesToFurigana: 'Parenthese To Furigana Transformation',
    qrLink: 'Lyrics QR Code',
    wordsToLearn: 'Words To Learn',
    aboutMe: 'About Me',
    aboutMeShort: 'About',
    aboutBio: 'Bio',
    aboutTvShows: 'TV Shows',
    aboutDrawing: 'Drawings',
    aboutTravel: 'Travel',
    more: 'More',
    allLinks: 'All Links',
    themeDark: 'Dark Mode',
    themeLight: 'Light Mode',
};

/**
 * Gets the title of the page for the given path, displayed in the navbar on mobile.
 * @param pathname the current url path (ex: window.location.pathname)
 * @param content the localized text
 * @returns the page title, or null if the page has no title (ex: the home page)
 */
export function getPageTitle(pathname: string, content: ContentPerLanguage): string | null {
    const normalizedPath = (pathname.length > 1) ? pathname.replace(/\/+$/, '') : pathname;
    const { pokePeru, japanese, aboutMe } = ROUTES;
    const titlesByRoute: Record<string, string> = {
        [ROUTES.sitemap]: content.allLinks,
        [ROUTES.techPortfolio]: content.softwareEngineeringPortfolioShort,
        [ROUTES.teacherPortfolio]: content.teachingPortfolioShort,
        [pokePeru.battle]: content.teachingPokePeru,
        [pokePeru.pokedex]: content.pokePeruPokedex,
        [pokePeru.gymleaders]: content.pokePeruGymLeaders,
        [pokePeru.info]: content.pokePeruInfo,
        [pokePeru.extendedUniverse.claremore.battle]: content.teachingPokePeru,
        [pokePeru.extendedUniverse.claremore.dex]: content.pokePeruPokedex,
        [pokePeru.extendedUniverse.claremore.gym]: content.pokePeruGymLeaders,
        [pokePeru.extendedUniverse.southCarolina.battle]: content.teachingPokePeru,
        [pokePeru.extendedUniverse.southCarolina.dex]: content.pokePeruPokedex,
        [pokePeru.extendedUniverse.southCarolina.gym]: content.pokePeruGymLeaders,
        [japanese.japaneseBible]: content.japaneseBible,
        [japanese.japanesePracticeLyrics]: content.japaneseCurrentSongShort,
        [japanese.japaneseMusicCovers]: content.japaneseMusicCovers,
        [japanese.japaneseParenthesesToFurigana]: content.japaneseParenthesesToFuriganaShort,
        [japanese.furiganaGenerator]: content.furiganaGeneratorShort,
        [japanese.massOrder]: content.massOrder,
        [japanese.qrLink]: content.qrLink,
        [aboutMe.bio]: content.aboutBio,
        [aboutMe.drawing]: content.aboutDrawing,
        [aboutMe.tvShows]: content.aboutTvShowsShort,
    };
    return titlesByRoute[normalizedPath] ?? null;
}

export default function NavigationBar({ themeManager }: NavigationBarProps) {
    const multiLangContent: MultiLangContent = {
        es,
        default: defaultText
    };
    const content: ContentPerLanguage = getContentByLanguage(multiLangContent, getBrowserLanguage());

    const [theme, setTheme] = useState<THEME>(themeManager.getCurrentTheme());
    // read the path after mount so server and client renders match during hydration
    const [pageTitle, setPageTitle] = useState<string | null>(null);
    useEffect(() => {
        themeManager.setupDarkMode();
        setPageTitle(getPageTitle(window.location.pathname, content));
    }, []);

    const darkModeButtonText = (theme === THEME.DARK) ? content.themeLight : content.themeDark;
    const darkModeButtonIcon = (theme === THEME.DARK) ? '/images/darkMode/dark-mode-light.png' : '/images/darkMode/dark-mode-dark.png';

    return (
        <>
            <Navbar className="jeffdotski-navbar" bg="dark" variant="dark" fixed="top" collapseOnSelect expand="sm">
                <Nav.Link href="/">
                    <Navbar.Brand className="brand">jeff.ski</Navbar.Brand>
                </Nav.Link>
                {pageTitle && <span className="navbar-mobile-title" data-testid="navbar-mobile-title">{pageTitle}</span>}
                <Navbar.Toggle aria-controls="basic-navbar-nav" />
                <Navbar.Collapse>
                    <Nav className="mr-auto">
                        <NavDropdown title={<><span className="nav-title-full">{content.teaching}</span><span className="nav-title-short">{content.teachingShort}</span></>} id="navigationbar-teaching">
                            <NavDropdown.Item href={ROUTES.teacherPortfolio}>{content.teachingPortfolio}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.external.resume.teacherEnglish} target="_blank" rel="noopener noreferrer">{content.teachingResume}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.pokePeru.battle}>{content.teachingPokePeru}</NavDropdown.Item>
                        </NavDropdown>
                        <NavDropdown title={<><span className="nav-title-full">{content.softwareEngineering}</span><span className="nav-title-short">{content.softwareEngineeringShort}</span></>} id="navigationbar-software-engineering">
                            <NavDropdown.Item href={ROUTES.techPortfolio}>{content.softwareEngineeringPortfolio}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.external.resume.softwareEngineer} target="_blank" rel="noopener noreferrer">{content.softwareEngineerResume}</NavDropdown.Item>
                        </NavDropdown>
                        <NavDropdown title={<><span className="nav-title-full">{content.japanese}</span><span className="nav-title-short">{content.japaneseShort}</span></>} id="navigationbar-japanese-studies">
                            <NavDropdown.Item href={ROUTES.japanese.japanesePracticeLyrics}>{content.japaneseCurrentSong}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.furiganaGenerator}>{content.furiganaGenerator}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.massOrder}>{content.massOrder}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.japaneseMusicCovers}>{content.japaneseMusicCovers}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.japaneseBible}>{content.japaneseBible}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.japaneseParenthesesToFurigana}>{content.japaneseParenthesesToFurigana}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.japanese.qrLink}>{content.qrLink}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.external.wordsToLearn}>{content.wordsToLearn}</NavDropdown.Item>
                        </NavDropdown>
                        <NavDropdown title={<><span className="nav-title-full">{content.aboutMe}</span><span className="nav-title-short">{content.aboutMeShort}</span></>} id="navigationbar-japanese-studies">
                            <NavDropdown.Item href={ROUTES.aboutMe.bio}>{content.aboutBio}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.aboutMe.tvShows}>{content.aboutTvShows}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.aboutMe.drawing}>{content.aboutDrawing}</NavDropdown.Item>
                            <NavDropdown.Item href={ROUTES.external.instagram}>{content.aboutTravel}</NavDropdown.Item>
                        </NavDropdown>
                    </Nav>
                    <Nav className="nav-more">
                        <NavDropdown title={content.more} id="navigationbar-more">
                            <NavDropdown.Item href={ROUTES.sitemap}>{content.allLinks}</NavDropdown.Item>
                            <NavDropdown.Divider />
                            <div className="more-dropdown-grid">
                                <Button
                                    variant="outline-none"
                                    className="darkMode-button"
                                    onClick={() => {
                                        themeManager.toggleTheme();
                                        setTheme(themeManager.getCurrentTheme());
                                    }}
                                >
                                    <img className="darkMode-icon" src={darkModeButtonIcon} alt={`${darkModeButtonText} mode`} />
                                    <span className="darkMode-button-text">{darkModeButtonText}</span>
                                </Button>
                            </div>
                        </NavDropdown>
                    </Nav>
                </Navbar.Collapse>
            </Navbar>
        </>
    );
}
