# Run with: python3 -m unittest discover tests
import gzip, json, pathlib, sys, tempfile, unittest, zipfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "collector"))
import share_history as sh

ROW = {"ts": "2020-01-02T03:04:05Z", "ms_played": 61000, "master_metadata_track_name": "Song", "ip_addr": "9.9.9.9",
       "master_metadata_album_artist_name": "Artist", "master_metadata_album_album_name": "Album", "conn_country": "PT",
       "platform": "my phone", "spotify_track_uri": "spotify:track:1", "skipped": True}


class ShareHistory(unittest.TestCase):
    def test_only_needed_fields_are_sent(self):
        pod = {"ts": "2019-01-01T00:00:00Z", "ms_played": 5, "episode_name": "Ep", "episode_show_name": "Show"}
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d) / "x.zip"
            with zipfile.ZipFile(f, "w") as z:
                z.writestr("a/Streaming_History_Audio_2020.json", json.dumps([ROW, pod, {"ts": "2020-01-01T00:00:00Z"}]))
            out = json.loads(gzip.decompress(sh.pack(sh.read(f))))["plays"]
        self.assertEqual(out, [
            {"t": 1546300800000, "ms": 5, "tr": "Ep", "ar": "Show", "al": "", "u": "", "s": "x", "p": 1},
            {"t": 1577934245000, "ms": 61000, "tr": "Song", "ar": "Artist", "al": "Album", "u": "spotify:track:1", "s": "x", "k": 1}])


if __name__ == "__main__":
    unittest.main()
