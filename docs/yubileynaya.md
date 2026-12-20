# Yubileynaya Street at the House of Culture

Open [the square in Walk](http://127.0.0.1:5177/?sky=overcast#walk=61.12442644,29.88068387,221.96,-5.6,42) with the development preview running. Use the same fragment on a Pages installation. The town centre card opens on the left path. The [three-quarter view](http://127.0.0.1:5177/?sky=overcast#walk=61.12448991,29.88042792,161.59,-2,22) looks across the flower bowls and granite bust.

## Reference views

The [frontal photograph by Пётр Иванов](https://commons.wikimedia.org/wiki/File:Кузнечное_Ровное_ДК_на_ул.Юбилейная.jpg) and the supplied oblique crop inform the head, shoulders, plinth and their proportions. Compare the [hall and pedestal together](http://127.0.0.1:5177/?sky=overcast#walk=61.12461843,29.88086456,210.94,-5.32,13.96). Retain the older brick hall. The finish of the exterior differs between dates.

The location and heading of each supplied Street View link are recorded below. Google did not return the original panoramas during this pass. Use the year selector at the [west junction](https://yandex.com/maps/?ll=29.880066%2C61.124610&panorama%5Bpoint%5D=29.880066%2C61.124610&panorama%5Bdirection%5D=155.55%2C5.95&z=18) to compare the 2019 and 2025 planting and street furniture. The [east approach](https://yandex.com/maps/?ll=29.881103%2C61.124421&panorama%5Bpoint%5D=29.881103%2C61.124421&panorama%5Bdirection%5D=146.68%2C5.28&z=18) shows the shops at No. 7. Yandex camera locations differ from the supplied positions. Use the nearest panorama for comparison and allow for the higher camera and differences in field of view.

| Subject | Street View request | Local Walk at 16∶10 |
| --- | --- | --- |
| Shops and crossing at No. 7 | [May 2019](https://www.google.com/maps/@?api=1&map_action=pano&pano=Y7AKrOkLSAShSItaIvTgDA&viewpoint=61.1244739,29.8808807&heading=146.68&pitch=5.28&fov=90) | [61.1244739,29.8808807,146.68,-5.28,64.01](http://127.0.0.1:5177/?sky=overcast#walk=61.1244739,29.8808807,146.68,-5.28,64.01) |
| Across the east lawn | [August 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=hgoomb-9WxHQkmZ-NwJ9fA&viewpoint=61.1244631,29.8808978&heading=246.10&pitch=5.02&fov=75) | [61.1244631,29.8808978,246.10,-5.02,51.24](http://127.0.0.1:5177/?sky=overcast#walk=61.1244631,29.8808978,246.10,-5.02,51.24) |
| Kindergarten and lane | [August 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=UFcVibEZ1zTvuCypL6Z99w&viewpoint=61.1244907,29.880688&heading=354.91&pitch=10.22&fov=61.6) | [61.1244907,29.880688,354.91,-10.22,40.87](http://127.0.0.1:5177/?sky=overcast#walk=61.1244907,29.880688,354.91,-10.22,40.87) |
| Gagarina corner and paths | [August 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=hH5DwF3cBPrW1ha50tHLYg&viewpoint=61.1246051,29.8800696&heading=155.55&pitch=5.95&fov=75) | [61.1246051,29.8800696,155.55,-5.95,51.24](http://127.0.0.1:5177/?sky=overcast#walk=61.1246051,29.8800696,155.55,-5.95,51.24) |
| North side of Yubileynaya | [August 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=QUs_otB1i-uMfbyo7Fs9sA&viewpoint=61.1243379,29.8815729&heading=343.31&pitch=7.71&fov=75) | [61.1243379,29.8815729,343.31,-7.71,51.24](http://127.0.0.1:5177/?sky=overcast#walk=61.1243379,29.8815729,343.31,-7.71,51.24) |
| Approach to No. 5 | [August 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=WIE-uO-BpiQa1p6sWDOruw&viewpoint=61.1242181,29.8821969&heading=128.51&pitch=8.41&fov=75) | [61.1242181,29.8821969,128.51,-8.41,51.24](http://127.0.0.1:5177/?sky=overcast#walk=61.1242181,29.8821969,128.51,-8.41,51.24) |

The model uses metres in the hall's local coordinates. The plinth centre is 8.43 m along the façade from its east corner and 30.58 m out from the wall. The total height above the pavement is estimated at 3.71 m. Ground levels between the foot of the stairs and the avenue are fitted to the frontal view. The back of the head, planting, shelter dimensions and shop details are inferred.

Run `node --test tools/test_walk.mjs` for the placement and geometry checks. With the development preview running, `python tools/verify_walk.py --square` traverses the paths, circles the base and checks the two flights of steps in both directions.

