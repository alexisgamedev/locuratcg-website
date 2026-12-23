import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

// The logo as vector shapes, all in the coordinates of the original 1254×1254 artwork.
const CHEST =
  'M343 232H911L1067 437L1057 481H699V564L661 603H593L554 564V481H196L186 437ZM362 266L240 430H346V374H435V329H528V289H726V329H819V374H907V430H1014L892 266ZM384 432V408H473V363H566V324H688V363H781V408H869V432ZM600 508H653V558H600ZM203 506H535V541H253L264 598H342V642H401V700H852V642H911V598H989L1000 541H719V506H1050L999 739H254ZM270 632H309V676H368V700H285ZM982 632H944V676H885V700H969Z'
const LETTER_Q = 'M312.7 951.3A107.4 101.4 0 1 0 266 982L236.8 943.2A57.5 55 0 1 1 281 911L272 900H216.5L289.5 996.5H346Z'
const LETTER_O =
  'M348 885.3A103.7 101.4 0 1 0 555.4 885.3A103.7 101.4 0 1 0 348 885.3ZM397.2 885.3A54.5 54.6 0 1 1 506.2 885.3A54.5 54.6 0 1 1 397.2 885.3Z'
const LETTER_L = 'M570 790H619.3V934.7H695.7V982.4H570Z'
const LETTER_A = 'M1000 789.2H1042.4L1133.5 980H1079L1067.3 954.7H974.5L963 980H910.5ZM1021 852.5L993.5 912H1048.5Z'
const TCG =
  'M472 1021H539V1038.4H514.7V1093.7H495.8V1038.4H472ZM619.2 1097.2C617.8 1096.9 614.7 1096.1 612.4 1095.4C583.7 1086.2 578.1 1044.5 603.3 1026.9C614.2 1019.3 630.1 1017.5 643.1 1022.5C649.6 1025.0 656.7 1030.6 656.7 1033.3C656.7 1034.1 646.7 1043.6 644.8 1044.6C643.9 1045.1 643.2 1044.7 640.7 1042.5C634.9 1037.4 625.6 1036.2 617.8 1039.7C615.0 1040.9 609.3 1047.0 608.4 1049.7C605.4 1058.7 607.0 1068.1 612.5 1073.5C620.7 1081.7 633.5 1081.9 641.9 1074.2C644.6 1071.7 644.9 1071.7 648.5 1075.0C658.1 1083.7 657.9 1083.4 654.9 1086.6C651.3 1090.3 642.1 1095.6 637.9 1096.3C636.9 1096.5 635.0 1096.9 633.6 1097.2C630.4 1097.8 622.9 1097.8 619.2 1097.2ZM745.2 1095.3C737.8 1095.0 736.3 1094.7 730.0 1092.0C720.9 1088.2 712.5 1079.0 709.8 1070.0C705.6 1056.1 707.8 1043.3 716.2 1032.6C727.1 1018.7 751.3 1014.7 768.7 1023.8C771.2 1025.1 774.5 1027.6 775.3 1028.9L776.1 1030.1L775.5 1031.2C774.9 1032.2 770.0 1037.9 766.8 1041.2C765.1 1043.0 764.6 1043.0 762.1 1041.1C755.6 1036.1 747.9 1035.0 739.0 1038.0C728.2 1041.7 723.5 1056.2 729.4 1067.9C732.5 1074.2 739.3 1078.0 748.3 1078.3C753.9 1078.5 760.2 1076.7 761.3 1074.6C761.8 1073.7 762.0 1068.2 761.6 1066.9C761.2 1065.7 761.3 1065.8 754.0 1065.5C745.3 1065.2 746.0 1065.8 746.0 1058.2C746.0 1051.3 746.0 1051.3 748.4 1051.0C752.3 1050.5 779.5 1051.0 779.9 1051.6C780.8 1052.7 780.3 1082.1 779.5 1083.2C777.3 1086.2 769.0 1091.1 763.2 1093.0C755.9 1095.4 753.7 1095.7 745.2 1095.3Z'

function ChestShape() {
  return <path d={CHEST} fillRule="evenodd" className="fill-primary" />
}

function WordShape() {
  return (
    <g fillRule="evenodd" className="fill-foreground">
      <path d={LETTER_Q} />
      <path d={LETTER_O} />
      <path d={LETTER_L} />
      <path d={LETTER_Q} transform="translate(577.5 0)" />
      <path d={LETTER_A} />
    </g>
  )
}

/** Horizontal logo for the header and footer. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" aria-label="Qolqa TCG" className={cn('flex shrink-0 items-center gap-3', className)}>
      <svg viewBox="186 232 881 507" className="h-7 w-auto" aria-hidden="true">
        <ChestShape />
      </svg>
      {/* The wordmark with TCG moved from below it to its right, a bit larger, on the same baseline. */}
      <svg viewBox="120 783 1592 215" className="h-[17px] w-auto" aria-hidden="true">
        <WordShape />
        <path d={TCG} className="fill-primary" transform="translate(383 -878) scale(1.7)" />
      </svg>
    </Link>
  )
}

/** Full stacked logo, as in the original artwork. */
export function LogoStacked({ className }: { className?: string }) {
  return (
    <svg viewBox="120 232 1014 867" className={className} role="img" aria-label="Qolqa TCG">
      <ChestShape />
      <WordShape />
      <path d={TCG} className="fill-primary" />
    </svg>
  )
}
