import rasterio, numpy as np
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds

url = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/35/V/PH/2025/7/S2C_35VPH_20250716_0_L2A/TCI.tif"
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MULTIRANGE="YES"):
    with rasterio.open(url) as src:
        out = np.zeros((3, 560, 560), dtype="uint8")
        reproject(
            rasterio.band(src, [1, 2, 3]),
            out,
            dst_crs="EPSG:4326",
            dst_transform=from_bounds(
                29.86 - 2800 / 53890,
                61.123 - 2800 / 111430,
                29.86 + 2800 / 53890,
                61.123 + 2800 / 111430,
                560,
                560,
            ),
            resampling=Resampling.bilinear,
        )
        print(out.mean((1, 2)))
        with rasterio.open(
            ".cache/satellite.png", "w", driver="PNG", width=560, height=560, count=3, dtype="uint8"
        ) as dst:
            dst.write(out)
