"""Acquire a small, reprojected area of ArcticDEM v4.1 and the EGM2008 geoid offset."""
import numpy as np
import rasterio
from rasterio.transform import from_bounds
from rasterio.warp import reproject, Resampling
from pathlib import Path

cache = Path(".cache")
url = "https://pgc-opendata-dems.s3.us-west-2.amazonaws.com/arcticdem/mosaics/v4.1/2m/32_71/32_71_2_2_2m_v4.1_dem.tif"
geoid = "https://cdn.proj.org/us_nga_egm08_25.tif"
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MULTIRANGE="YES"):
    if not (cache / "arctic.npy").exists():
        with rasterio.open(url) as src:
            print(src.bounds, src.crs, src.nodata, flush=True)
            arr = np.zeros((2801, 2801), dtype="float32")
            reproject(
                rasterio.band(src, 1),
                arr,
                dst_crs="EPSG:4326",
                dst_transform=from_bounds(
                    29.86 - 2801 / 53890,
                    61.123 - 2801 / 111430,
                    29.86 + 2801 / 53890,
                    61.123 + 2801 / 111430,
                    2801,
                    2801,
                ),
                dst_nodata=np.nan,
                resampling=Resampling.bilinear,
            )
            np.save(cache / "arctic.npy", arr)
            print(np.nanpercentile(arr, [0, 1, 10, 50, 90, 99, 100]), np.isnan(arr).mean(), flush=True)
    if not (cache / "offset.npy").exists():
        with rasterio.open(geoid) as src:
            arr = np.zeros((2, 2), dtype="float32")
            reproject(
                rasterio.band(src, 1),
                arr,
                dst_crs="EPSG:4326",
                dst_transform=from_bounds(
                    29.86 - 5600 / 53890,
                    61.123 - 5600 / 111430,
                    29.86 + 5600 / 53890,
                    61.123 + 5600 / 111430,
                    2,
                    2,
                ),
                resampling=Resampling.bilinear,
            )
            print(arr)
            np.save(cache / "offset.npy", arr)
